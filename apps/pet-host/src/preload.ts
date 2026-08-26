import { contextBridge, ipcRenderer } from 'electron';
import type { EventEmitter } from 'node:events';
import { fromEvent, map, type Observable } from 'rxjs';
import {
    PET_ACTION_CHANGED_CHANNEL,
    PET_DRAG_END_CHANNEL,
    PET_DRAG_START_CHANNEL,
    PET_DRAG_UPDATE_CHANNEL,
    PET_GET_STATE_CHANNEL,
    PET_VISIBILITY_CHANGED_CHANNEL,
    PET_RESIZE_END_CHANNEL,
    PET_RESIZE_START_CHANNEL,
    PET_RESIZE_UPDATE_CHANNEL,
    PET_MANAGER_ADD_PET_CHANNEL,
    PET_MANAGER_DELETE_PET_CHANNEL,
    PET_MANAGER_GET_STATE_CHANNEL,
    PET_MANAGER_HIDE_PET_CHANNEL,
    PET_MANAGER_QUIT_APP_CHANNEL,
    PET_MANAGER_SELECT_PET_CHANNEL,
    PET_MANAGER_SHOW_PET_CHANNEL,
    type PetActionChangedEvent,
    type PetHostApi,
    type PetWindowPointerPosition,
    type PetManagerApi,
    type PetManagerState,
    type PetVisibilityChangedEvent,
    type PetState,
} from '@codex-pets-desktop/pet-shared';

const petActionChanges$: Observable<PetActionChangedEvent> = fromEvent<
    readonly [Electron.IpcRendererEvent, unknown]
>(ipcRenderer as EventEmitter, PET_ACTION_CHANGED_CHANNEL).pipe(
    map(([, value]) => value as PetActionChangedEvent),
);

const petVisibilityChanges$: Observable<PetVisibilityChangedEvent> = fromEvent<
    readonly [Electron.IpcRendererEvent, unknown]
>(ipcRenderer as EventEmitter, PET_VISIBILITY_CHANGED_CHANNEL).pipe(
    map(([, value]) => value as PetVisibilityChangedEvent),
);

const petHostApi: PetHostApi = {
    async getPetState(): Promise<PetState | null> {
        return ipcRenderer.invoke(
            PET_GET_STATE_CHANNEL,
        ) as Promise<PetState | null>;
    },

    startPetDrag(position: PetWindowPointerPosition): void {
        ipcRenderer.send(PET_DRAG_START_CHANNEL, position);
    },

    updatePetDrag(position: PetWindowPointerPosition): void {
        ipcRenderer.send(PET_DRAG_UPDATE_CHANNEL, position);
    },

    endPetDrag(): void {
        ipcRenderer.send(PET_DRAG_END_CHANNEL);
    },

    startPetResize(position: PetWindowPointerPosition): void {
        ipcRenderer.send(PET_RESIZE_START_CHANNEL, position);
    },

    updatePetResize(position: PetWindowPointerPosition): void {
        ipcRenderer.send(PET_RESIZE_UPDATE_CHANNEL, position);
    },

    endPetResize(): void {
        ipcRenderer.send(PET_RESIZE_END_CHANNEL);
    },

    onPetActionChanged(
        listener: (event: PetActionChangedEvent) => void,
    ): () => void {
        const subscription = petActionChanges$.pipe().subscribe(listener);

        return () => {
            subscription.unsubscribe();
        };
    },
};

contextBridge.exposeInMainWorld('petHost', petHostApi);

const petManagerApi: PetManagerApi = {
    async getState(): Promise<PetManagerState> {
        return ipcRenderer.invoke(
            PET_MANAGER_GET_STATE_CHANNEL,
        ) as Promise<PetManagerState>;
    },

    async addPet(commandText: string): Promise<PetManagerState> {
        return ipcRenderer.invoke(
            PET_MANAGER_ADD_PET_CHANNEL,
            commandText,
        ) as Promise<PetManagerState>;
    },

    async selectPet(petId: string): Promise<PetManagerState> {
        return ipcRenderer.invoke(
            PET_MANAGER_SELECT_PET_CHANNEL,
            petId,
        ) as Promise<PetManagerState>;
    },

    async deletePet(petId: string): Promise<PetManagerState> {
        return ipcRenderer.invoke(
            PET_MANAGER_DELETE_PET_CHANNEL,
            petId,
        ) as Promise<PetManagerState>;
    },

    async hidePet(): Promise<void> {
        return ipcRenderer.invoke(
            PET_MANAGER_HIDE_PET_CHANNEL,
        ) as Promise<void>;
    },

    async showPet(): Promise<void> {
        return ipcRenderer.invoke(
            PET_MANAGER_SHOW_PET_CHANNEL,
        ) as Promise<void>;
    },

    async quitApp(): Promise<void> {
        return ipcRenderer.invoke(
            PET_MANAGER_QUIT_APP_CHANNEL,
        ) as Promise<void>;
    },

    onPetVisibilityChanged(
        listener: (event: PetVisibilityChangedEvent) => void,
    ): () => void {
        const subscription = petVisibilityChanges$.pipe().subscribe(listener);

        return () => {
            subscription.unsubscribe();
        };
    },
};

contextBridge.exposeInMainWorld('petManager', petManagerApi);
