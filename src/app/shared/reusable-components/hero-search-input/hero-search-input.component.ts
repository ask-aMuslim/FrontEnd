import {
    ChangeDetectionStrategy,
    Component,
    computed,
    input,
    output,
    signal,
} from '@angular/core';


type HeroSearchVisualState = 'default' | 'hovering' | 'writing' | 'finished';

@Component({
    selector: 'app-hero-search-input',
    standalone: true,
    imports: [],
    templateUrl: './hero-search-input.component.html',
    styleUrls: ['./hero-search-input.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeroSearchInputComponent {
    readonly inputId = input<string>('hero-search');
    readonly name = input<string>('q');
    readonly value = input<string>('');
    readonly placeholder = input<string>('Do you have a religious question in mind?');
    readonly ariaLabel = input<string>('Search question');
    readonly disabled = input<boolean>(false);

    readonly valueChange = output<string>();
    readonly submitted = output<void>();

    private readonly hovered = signal(false);
    private readonly focused = signal(false);

    readonly visualState = computed<HeroSearchVisualState>(() => {
        if (this.focused()) {
            return 'writing';
        }

        if (this.value().trim().length > 0) {
            return 'finished';
        }

        if (this.hovered()) {
            return 'hovering';
        }

        return 'default';
    });

    onMouseEnter(): void {
        if (this.disabled()) {
            return;
        }

        this.hovered.set(true);
    }

    onMouseLeave(): void {
        this.hovered.set(false);
    }

    onFocus(): void {
        if (this.disabled()) {
            return;
        }

        this.focused.set(true);
    }

    onBlur(): void {
        this.focused.set(false);
    }

    onInput(event: Event): void {
        const target = event.target as HTMLInputElement | null;
        this.valueChange.emit(target?.value ?? '');
    }

    onKeydown(event: KeyboardEvent): void {
        if (event.key !== 'Enter') {
            return;
        }

        if (this.disabled()) {
            return;
        }

        event.preventDefault();
        this.submitted.emit();
    }
}
