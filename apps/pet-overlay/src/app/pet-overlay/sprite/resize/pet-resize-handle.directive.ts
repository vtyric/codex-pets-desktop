import { Directive, ElementRef, inject } from '@angular/core';
import type { PetResizePointerPosition } from '@codex-pets-desktop/pet-shared';
import { PetHostResizeService } from '../../host/pet-host-resize.service';

@Directive({
    host: {
        '(lostpointercapture)': 'cancelResize($event)',
        '(pointercancel)': 'cancelResize($event)',
        '(pointerdown)': 'startResize($event)',
        '(pointermove)': 'updateResize($event)',
        '(pointerup)': 'finishResize($event)',
    },
    selector: '[appPetResizeHandle]',
})
export class PetResizeHandleDirective {
    private readonly element = inject(ElementRef<HTMLElement>);
    private readonly host = inject(PetHostResizeService);
    private activePointerId: number | null = null;

    protected startResize(event: PointerEvent): void {
        if (!event.isPrimary || event.button !== 0) {
            return;
        }

        event.preventDefault();
        this.activePointerId = event.pointerId;
        this.element.nativeElement.setPointerCapture(event.pointerId);
        this.host.start(readPointerPosition(event));
    }

    protected updateResize(event: PointerEvent): void {
        if (event.pointerId !== this.activePointerId) {
            return;
        }

        event.preventDefault();
        this.host.update(readPointerPosition(event));
    }

    protected finishResize(event: PointerEvent): void {
        if (event.pointerId !== this.activePointerId) {
            return;
        }

        event.preventDefault();
        this.host.update(readPointerPosition(event));
        this.stopResize(event.pointerId);
    }

    protected cancelResize(event: PointerEvent): void {
        if (event.pointerId === this.activePointerId) {
            this.stopResize(event.pointerId);
        }
    }

    private stopResize(pointerId: number): void {
        this.activePointerId = null;
        this.host.end();

        if (this.element.nativeElement.hasPointerCapture(pointerId)) {
            this.element.nativeElement.releasePointerCapture(pointerId);
        }
    }
}

function readPointerPosition(event: PointerEvent): PetResizePointerPosition {
    return {
        screenX: event.screenX,
        screenY: event.screenY,
    };
}
