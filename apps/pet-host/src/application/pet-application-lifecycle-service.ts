import { app } from 'electron';

export class PetApplicationLifecycleService {
    quit(): void {
        setImmediate(() => {
            app.quit();
        });
    }
}
