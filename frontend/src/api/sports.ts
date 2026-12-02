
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
    const { data } = await api.get<Sport[]>('/sports');
    return data;
}

export async function createSport(
    sport: SportPayload,
    videoFile: File
): Promise<Sport> {
    const formData = createSportFormData(sport, videoFile);

    const { data } = await api.post<Sport>('/sports', formData);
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

    return data;
}

export async function deleteSport(id: string) {
    const { data } = await api.delete<{ message: string }>(
        `/sports/${id}`
    );

    return data;
}
