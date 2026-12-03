
import api from './client';

export interface Sport {
    _id: string;
    name: string;
    slug: string;
    description: string;
    videoUrl: string;
    createdAt?: string;
}

export interface SportPayload {
    name: string;
    description: string;
}

const SPORTS_CACHE_TTL_MS = 30_000;
let cachedSports: { data: Sport[]; expiresAt: number } | null = null;
let sportsRequest: Promise<Sport[]> | null = null;
let sportsCacheGeneration = 0;

export function invalidateSportsCache() {
    cachedSports = null;
    sportsCacheGeneration += 1;
    sportsRequest = null;
}

function createSportFormData(
    sport: SportPayload,
    videoFile?: File | null
): FormData {
    const formData = new FormData();

    formData.append('name', sport.name.trim());
    formData.append('description', sport.description.trim());

    if (videoFile) {
        formData.append('video', videoFile);
    }

    return formData;
}

export async function fetchSports(): Promise<Sport[]> {
    if (cachedSports && cachedSports.expiresAt > Date.now()) {
        return cachedSports.data;
    }

    if (sportsRequest) return sportsRequest;

    const requestGeneration = sportsCacheGeneration;
    const request = api.get<Sport[]>('/sports')
        .then(({ data }) => {
            if (requestGeneration === sportsCacheGeneration) {
                cachedSports = {
                    data,
                    expiresAt: Date.now() + SPORTS_CACHE_TTL_MS,
                };
            }
            return data;
        })
        .finally(() => {
            if (sportsRequest === request) sportsRequest = null;
        });

    sportsRequest = request;
    return request;
}

export async function createSport(
    sport: SportPayload,
    videoFile: File
): Promise<Sport> {
    const formData = createSportFormData(sport, videoFile);

    const { data } = await api.post<Sport>('/sports', formData);
    invalidateSportsCache();
    return data;
}

export async function updateSport(
    id: string,
    sport: SportPayload,
    videoFile?: File | null
): Promise<Sport> {
    const formData = createSportFormData(sport, videoFile);

    const { data } = await api.put<Sport>(
        `/sports/${id}`,
        formData
    );

    invalidateSportsCache();
    return data;
}

export async function deleteSport(id: string) {
    const { data } = await api.delete<{ message: string }>(
        `/sports/${id}`
    );

    invalidateSportsCache();
    return data;
}
