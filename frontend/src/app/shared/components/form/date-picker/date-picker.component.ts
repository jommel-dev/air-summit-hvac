
import { Component, Input, Output, EventEmitter, ElementRef, ViewChild } from '@angular/core';
import flatpickr from 'flatpickr';
import 'flatpickr/dist/flatpickr.css';
import { LabelComponent } from '../label/label.component';

@Component({
  selector: 'app-date-picker',
  imports: [LabelComponent],
  templateUrl: './date-picker.component.html',
  styles: ``
})
export class DatePickerComponent {

  @Input() id!: string;
  @Input() mode: 'single' | 'multiple' | 'range' | 'time' = 'single';
  @Input() defaultDate?: string | Date | string[] | Date[];
  @Input() label?: string;
  @Input() placeholder?: string;
  /** When true, calendar is always shown inline. When false, opens as a popup. */
  @Input() staticCalendar = true;
  @Output() dateChange = new EventEmitter<any>();

  @ViewChild('dateInput', { static: false }) dateInput!: ElementRef<HTMLInputElement>;

  private flatpickrInstance: flatpickr.Instance | undefined;

  ngAfterViewInit() {
    const dialogLayer = this.findDialogLayer();
    this.flatpickrInstance = flatpickr(this.dateInput.nativeElement, {
      mode: this.mode,
      static: this.staticCalendar,
      // Keep the popup inside the open dialog so the dialog cannot cover it.
      appendTo: this.staticCalendar ? undefined : dialogLayer,
      monthSelectorType: 'static',
      dateFormat: 'Y-m-d',
      defaultDate: this.defaultDate,
      position: this.staticCalendar
        ? 'auto'
        : (_instance, customPositionElement) => {
            this.placeCalendarOverField(customPositionElement);
          },
      onOpen: () => {
        this.placeCalendarOverField();
        requestAnimationFrame(() => this.placeCalendarOverField());
      },
      onChange: (selectedDates, dateStr, instance) => {
        this.dateChange.emit({ selectedDates, dateStr, instance });
      }
    });
  }

  /**
   * The report dialog is a high stacking layer. A calendar on document.body
   * paints underneath it. Mounting on that layer lets the month overlap the dialog.
   */
  private findDialogLayer(): HTMLElement {
    let node: HTMLElement | null = this.dateInput?.nativeElement?.parentElement ?? null;
    while (node) {
      const position = getComputedStyle(node).position;
      if (position === 'fixed' || position === 'absolute') {
        return node;
      }
      node = node.parentElement;
    }

    return document.body;
  }

  /**
   * Keep the popup calendar on top of the dialog and inside the viewport.
   */
  private placeCalendarOverField(customPositionElement?: HTMLElement): void {
    if (this.staticCalendar) {
      return;
    }

    const calendar = this.flatpickrInstance?.calendarContainer;
    const input = customPositionElement ?? this.dateInput?.nativeElement;
    if (!calendar || !input) {
      return;
    }

    const margin = 8;
    const inputBounds = input.getBoundingClientRect();
    const calendarHeight = calendar.offsetHeight || 320;
    const calendarWidth = calendar.offsetWidth || 308;
    const spaceBelow = window.innerHeight - inputBounds.bottom;
    const spaceAbove = inputBounds.top;
    const openAbove = spaceBelow < calendarHeight + margin && spaceAbove >= calendarHeight + margin;

    let top = openAbove
      ? inputBounds.top - calendarHeight - 2
      : inputBounds.bottom + 2;
    top = Math.max(margin, Math.min(top, window.innerHeight - calendarHeight - margin));

    let left = inputBounds.left;
    if (left + calendarWidth > window.innerWidth - margin) {
      left = Math.max(margin, inputBounds.right - calendarWidth);
    }
    left = Math.max(margin, Math.min(left, window.innerWidth - calendarWidth - margin));

    calendar.style.setProperty('position', 'fixed', 'important');
    calendar.style.setProperty('top', `${top}px`, 'important');
    calendar.style.setProperty('left', `${left}px`, 'important');
    calendar.style.setProperty('right', 'auto', 'important');
    calendar.style.setProperty('bottom', 'auto', 'important');
    calendar.style.setProperty('z-index', '30', 'important');
  }

  clear(): void {
    this.flatpickrInstance?.clear(true);
  }

  ngOnDestroy() {
    if (this.flatpickrInstance) {
      this.flatpickrInstance.destroy();
    }
  }
}
