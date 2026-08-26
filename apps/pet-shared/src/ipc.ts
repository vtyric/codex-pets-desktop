export const PET_GET_STATE_CHANNEL = 'pet:get-state';
export const PET_ACTION_CHANGED_CHANNEL = 'pet:action-changed';
export const PET_VISIBILITY_CHANGED_CHANNEL = 'pet:visibility-changed';
export const PET_DRAG_START_CHANNEL = 'pet:drag-start';
export const PET_DRAG_UPDATE_CHANNEL = 'pet:drag-update';
export const PET_DRAG_END_CHANNEL = 'pet:drag-end';
export const PET_RESIZE_START_CHANNEL = 'pet:resize-start';
export const PET_RESIZE_UPDATE_CHANNEL = 'pet:resize-update';
export const PET_RESIZE_END_CHANNEL = 'pet:resize-end';
export const PET_MANAGER_ADD_PET_CHANNEL = 'pet-manager:add-pet';
export const PET_MANAGER_GET_STATE_CHANNEL = 'pet-manager:get-state';
export const PET_MANAGER_SELECT_PET_CHANNEL = 'pet-manager:select-pet';
export const PET_MANAGER_DELETE_PET_CHANNEL = 'pet-manager:delete-pet';
export const PET_MANAGER_HIDE_PET_CHANNEL = 'pet-manager:hide-pet';
export const PET_MANAGER_SHOW_PET_CHANNEL = 'pet-manager:show-pet';
export const PET_MANAGER_QUIT_APP_CHANNEL = 'pet-manager:quit-app';

export type {
    CodexPetManifest,
    PetAction,
    PetMood,
    PetState,
    PetWindowSize,
} from '@codex-pets-desktop/pet-domain';
export type {
    AppPetDeleteCommand,
    AppPetManagerAction,
    AppPetManagerCommand,
    AppPetManagerItem,
    AppPetManagerListRegion,
    AppPetManagerMenu,
    AppPetManagerMenuRegion,
    AppPetManagerRegion,
    AppPetManagerView,
    AppRunningPetControls,
    AppRunningPetStatus,
    InstalledPetManifest,
    PetCatalogItem,
    PetManagerPetPreview,
    PetManagerState,
} from './pet-manager';

import type { PetAction, PetState } from '@codex-pets-desktop/pet-domain';
import type { AppRunningPetControls, PetManagerState } from './pet-manager';

export interface PetActionChangedEvent {
    action: PetAction;
}

export interface PetVisibilityChangedEvent {
    isVisible: boolean;
    runningPetControls: AppRunningPetControls;
}

export interface PetWindowPointerPosition {
    screenX: number;
    screenY: number;
}

export interface PetHostApi {
    getPetState(): Promise<PetState | null>;
    startPetDrag(position: PetWindowPointerPosition): void;
    updatePetDrag(position: PetWindowPointerPosition): void;
    endPetDrag(): void;
    startPetResize(position: PetWindowPointerPosition): void;
    updatePetResize(position: PetWindowPointerPosition): void;
    endPetResize(): void;
    onPetActionChanged(
        listener: (event: PetActionChangedEvent) => void,
    ): () => void;
}

export interface PetManagerApi {
    getState(): Promise<PetManagerState>;
    addPet(commandText: string): Promise<PetManagerState>;
    selectPet(petId: string): Promise<PetManagerState>;
    deletePet(petId: string): Promise<PetManagerState>;
    hidePet(): Promise<void>;
    showPet(): Promise<void>;
    quitApp(): Promise<void>;
    onPetVisibilityChanged(
        listener: (event: PetVisibilityChangedEvent) => void,
    ): () => void;
}
