import { Directive, ElementRef, inject } from '@angular/core';
import { PetHostDragService } from '../../host/pet-host-drag.service';
import {
    canStartPetPointerGesture,
    readPetPointerPosition,
} from '../interaction/pet-pointer-event';

@Directive({
    host: {
        '(lostpointercapture)': 'cancelDrag($event)',
        '(pointercancel)': 'cancelDrag($event)',
        '(pointerdown)': 'startDrag($event)',
        '(pointermove)': 'updateDrag($event)',
        '(pointerup)': 'finishDrag($event)',
    },
    selector: '[appPetDrag]',
})
export class PetDragDirective {
    private readonly element = inject(ElementRef<HTMLElement>);
    private readonly host = inject(PetHostDragService);
    private activePointerId: number | null = null;

    protected startDrag(event: PointerEvent): void {
        if (!canStartPetPointerGesture(event)) {
            return;
        }

        event.preventDefault();
        this.activePointerId = event.pointerId;
        this.element.nativeElement.setPointerCapture(event.pointerId);
        this.host.start(readPetPointerPosition(event));
    }

    protected updateDrag(event: PointerEvent): void {
        if (event.pointerId !== this.activePointerId) {
            return;
        }

        event.preventDefault();
        this.host.update(readPetPointerPosition(event));
    }

    protected finishDrag(event: PointerEvent): void {
        if (event.pointerId !== this.activePointerId) {
            return;
        }

        event.preventDefault();
        this.host.update(readPetPointerPosition(event));
        this.stopDrag(event.pointerId);
    }

    protected cancelDrag(event: PointerEvent): void {
        if (event.pointerId === this.activePointerId) {
            this.stopDrag(event.pointerId);
        }
    }

    private stopDrag(pointerId: number): void {
        this.activePointerId = null;
        this.host.end();

        if (this.element.nativeElement.hasPointerCapture(pointerId)) {
            this.element.nativeElement.releasePointerCapture(pointerId);
        }
    }
}
