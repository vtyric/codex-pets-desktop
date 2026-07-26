import { Component, OnInit, signal } from '@angular/core';
import type { PetState } from '@codex-pets-desktop/pet-domain';
import { PetWindowComponent } from './window/pet-window.component';

@Component({
    imports: [PetWindowComponent],
    selector: 'app-pet-overlay',
    templateUrl: './pet-overlay.component.html',
})
export class PetOverlayComponent implements OnInit {
    protected readonly petState = signal<PetState | null>(null);

    async ngOnInit(): Promise<void> {
        const petHost = window.petHost;

        if (!petHost) {
            return;
        }

        try {
            this.petState.set(await petHost.getPetState());
        } catch {
            this.petState.set(null);
        }
    }
}
