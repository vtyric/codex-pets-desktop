import { Injectable } from '@angular/core';
import type { PetWindowPointerPosition } from '@codex-pets-desktop/pet-shared';

@Injectable({
    providedIn: 'root',
})
export class PetHostDragService {
    start(position: PetWindowPointerPosition): void {
        window.petHost?.startPetDrag(position);
    }

    update(position: PetWindowPointerPosition): void {
        window.petHost?.updatePetDrag(position);
    }

    end(): void {
        window.petHost?.endPetDrag();
    }
}
