import { Component } from '@angular/core';
import { PetResizeHandleDirective } from './pet-resize-handle.directive';

@Component({
    imports: [PetResizeHandleDirective],
    selector: 'app-pet-resize-handle',
    templateUrl: './pet-resize-handle.component.html',
    styleUrl: './pet-resize-handle.component.scss',
})
export class PetResizeHandleComponent {}
