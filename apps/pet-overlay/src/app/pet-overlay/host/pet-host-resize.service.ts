import { Injectable } from '@angular/core';
import type { PetWindowPointerPosition } from '@codex-pets-desktop/pet-shared';

@Injectable({
    providedIn: 'root',
})
export class PetHostResizeService {
    start(position: PetWindowPointerPosition): void {
        window.petHost?.startPetResize(position);
    }

    update(position: PetWindowPointerPosition): void {
        window.petHost?.updatePetResize(position);
    }

    end(): void {
        window.petHost?.endPetResize();
    }
}
