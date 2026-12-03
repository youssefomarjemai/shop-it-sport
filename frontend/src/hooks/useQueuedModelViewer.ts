import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

type ModelStatus = 'waiting' | 'loading' | 'loaded' | 'error';

interface ModelState {
    request: object;
    status: ModelStatus;
}

interface QueueEntry {
    signal: AbortSignal;
    resolve: (release: () => void) => void;
    reject: (error: Error) => void;
    onAbort: () => void;
}

interface ModelLoadReservation {
    request: object;
    release: () => void;
}

const MAX_CONCURRENT_MODEL_LOADS = 2;
let activeModelLoads = 0;
const modelLoadQueue: QueueEntry[] = [];

function createAbortError() {
    const error = new Error('Chargement du modèle annulé.');
    error.name = 'AbortError';
    return error;
}

function drainModelLoadQueue() {
    while (
        activeModelLoads < MAX_CONCURRENT_MODEL_LOADS &&
        modelLoadQueue.length > 0
    ) {
        const entry = modelLoadQueue.shift()!;

        if (entry.signal.aborted) {
            entry.signal.removeEventListener('abort', entry.onAbort);
            entry.reject(createAbortError());
            continue;
        }

        entry.signal.removeEventListener('abort', entry.onAbort);
        activeModelLoads += 1;

        let released = false;
        entry.resolve(() => {
            if (released) return;
            released = true;
            activeModelLoads -= 1;
            drainModelLoadQueue();
        });
    }
}

function acquireModelLoadSlot(signal: AbortSignal): Promise<() => void> {
    return new Promise((resolve, reject) => {
        if (signal.aborted) {
            reject(createAbortError());
            return;
        }

        const entry: QueueEntry = {
            signal,
            resolve,
            reject,
            onAbort: () => {
                const index = modelLoadQueue.indexOf(entry);
                if (index === -1) return;

                modelLoadQueue.splice(index, 1);
                signal.removeEventListener('abort', entry.onAbort);
                reject(createAbortError());
            },
        };

        signal.addEventListener('abort', entry.onAbort, { once: true });
        modelLoadQueue.push(entry);
        drainModelLoadQueue();
    });
}

export function useQueuedModelViewer(src: string, isVisible: boolean) {
    const request = useMemo(() => ({ src }), [src]);
    const [libraryReady, setLibraryReady] = useState(false);
    const [libraryError, setLibraryError] = useState(false);
    const [modelState, setModelState] = useState<ModelState>({
        request,
        status: 'waiting',
    });
    const activeRequestRef = useRef<object | null>(null);
    const releaseRef = useRef<ModelLoadReservation | null>(null);
    const viewerRef = useRef<HTMLElement | null>(null);

    useEffect(() => {
        if (!isVisible) return;

        let cancelled = false;

        import('@google/model-viewer')
            .then(() => {
                if (!cancelled) setLibraryReady(true);
            })
            .catch((error) => {
                console.error('Erreur bibliothèque 3D :', error);
                if (!cancelled) setLibraryError(true);
            });

        return () => {
            cancelled = true;
        };
    }, [isVisible]);

    useEffect(() => {
        activeRequestRef.current = request;

        if (!isVisible || !libraryReady || libraryError) return;

        const controller = new AbortController();

        acquireModelLoadSlot(controller.signal)
            .then((release) => {
                if (
                    controller.signal.aborted ||
                    activeRequestRef.current !== request
                ) {
                    release();
                    return;
                }

                releaseRef.current = { request, release };
                setModelState({ request, status: 'loading' });
            })
            .catch((error: unknown) => {
                if (error instanceof Error && error.name === 'AbortError') {
                    return;
                }

                console.error('Erreur de file de chargement 3D :', error);
                if (activeRequestRef.current === request) {
                    setModelState({ request, status: 'error' });
                }
            });

        return () => {
            controller.abort();

            if (activeRequestRef.current === request) {
                activeRequestRef.current = null;
            }

            if (releaseRef.current?.request === request) {
                releaseRef.current.release();
                releaseRef.current = null;
            }
        };
    }, [isVisible, libraryReady, libraryError, request]);

    const releaseModelLoadSlot = (loadedRequest: object) => {
        if (releaseRef.current?.request !== loadedRequest) return;

        releaseRef.current.release();
        releaseRef.current = null;
    };

    const onLoad = useCallback(() => {
        releaseModelLoadSlot(request);
        if (activeRequestRef.current !== request) return;
        setModelState({ request, status: 'loaded' });
    }, [request]);

    const onError = useCallback(() => {
        releaseModelLoadSlot(request);
        if (activeRequestRef.current !== request) return;
        console.error('Erreur de chargement du modèle 3D :', src);
        setModelState({ request, status: 'error' });
    }, [request, src]);

    const modelViewerRef = useCallback(
        (element: HTMLElement | null) => {
            const previousElement = viewerRef.current;
            if (previousElement) {
                previousElement.removeEventListener('load', onLoad);
                previousElement.removeEventListener('error', onError);
            }

            viewerRef.current = element;
            if (element) {
                element.addEventListener('load', onLoad);
                element.addEventListener('error', onError);
            }
        },
        [onError, onLoad]
    );

    return {
        status: libraryError
            ? 'error'
            : modelState.request === request
                ? modelState.status
                : 'waiting',
        modelViewerRef,
    };
}
