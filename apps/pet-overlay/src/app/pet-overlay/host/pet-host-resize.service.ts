import { Injectable } from '@angular/core';
import type { PetResizePointerPosition } from '@codex-pets-desktop/pet-shared';

@Injectable({
    providedIn: 'root',
})
export class PetHostResizeService {
    start(position: PetResizePointerPosition): void {
        window.petHost?.startPetResize(position);
    }

    update(position: PetResizePointerPosition): void {
        window.petHost?.updatePetResize(position);
    }

    end(): void {
        window.petHost?.endPetResize();
    }
}
