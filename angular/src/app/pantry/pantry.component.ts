import { ChangeDetectorRef, Component, DestroyRef, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AbstractControl, FormBuilder, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { LocalizationPipe } from '@abp/ng.core';
import {
  ConfirmationService,
  Confirmation,
  ModalComponent,
  ButtonComponent,
  ModalCloseDirective,
} from '@abp/ng.theme.shared';
import { PantryItemService } from '../proxy/pantry/pantry-item.service';
import { PantryItemDto, UpdatePantryItemDto } from '../proxy/pantry/models';

@Component({
  selector: 'app-pantry',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    LocalizationPipe,
    ModalComponent,
    ButtonComponent,
    ModalCloseDirective,
  ],
  templateUrl: './pantry.component.html',
})
export class PantryComponent implements OnInit {
  private pantryService = inject(PantryItemService);
  private confirmationService = inject(ConfirmationService);
  private fb = inject(FormBuilder);
  private cdr = inject(ChangeDetectorRef, { optional: true });
  private destroyRef = inject(DestroyRef, { optional: true });
  private destroyed = false;

  items: PantryItemDto[] = [];
  isLoading = false;
  hasError = false;

  isModalOpen = false;
  isSaving = false;
  selectedId = '';
  form!: FormGroup;

  constructor() {
    this.destroyRef?.onDestroy(() => {
      this.destroyed = true;
    });
  }

  private actualizarVista(): void {
    if (this.destroyed || !this.cdr) {
      return;
    }
    this.cdr.markForCheck();
    this.cdr.detectChanges();
  }

  ngOnInit(): void {
    this.crearFormulario();
    this.cargarDatos();
  }

  crearFormulario(): void {
    this.form = this.fb.group({
      quantity: [null, [Validators.min(0)]],
      unit: ['', [Validators.maxLength(50)]],
      expirationDate: [null, [this.validarFecha]],
    });
  }

  private validarFecha(control: AbstractControl): ValidationErrors | null {
    const valor = control.value;
    if (!valor) {
      return null;
    }
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(valor));
    if (!match) {
      return { invalidDate: true };
    }
    const anio = Number(match[1]);
    const mes = Number(match[2]);
    const dia = Number(match[3]);
    const fecha = new Date(Date.UTC(anio, mes - 1, dia));
    const esValida =
      fecha.getUTCFullYear() === anio &&
      fecha.getUTCMonth() === mes - 1 &&
      fecha.getUTCDate() === dia;
    return esValida ? null : { invalidDate: true };
  }

  cargarDatos(): void {
    this.isLoading = true;
    this.hasError = false;
    this.cdr?.markForCheck();

    this.pantryService.getList({ skipCount: 0, maxResultCount: 100 }, { skipHandleError: true }).subscribe({
      next: (res) => {
        this.items = res.items || [];
        this.isLoading = false;
        this.actualizarVista();
      },
      error: () => {
        this.hasError = true;
        this.isLoading = false;
        this.actualizarVista();
      },
    });
  }

  abrirEditar(item: PantryItemDto): void {
    if (!item.id) {
      return;
    }
    this.selectedId = item.id;
    let fecha = '';
    if (item.expirationDate) {
      fecha = item.expirationDate.split('T')[0];
    }

    this.form.patchValue({
      quantity: item.quantity,
      unit: item.unit,
      expirationDate: fecha,
    });

    this.isModalOpen = true;
    this.actualizarVista();
  }

  guardar(): void {
    if (this.form.invalid || !this.selectedId) {
      return;
    }

    this.isSaving = true;
    const datos: UpdatePantryItemDto = {
      quantity: this.form.value.quantity !== null && this.form.value.quantity !== '' ? Number(this.form.value.quantity) : null,
      unit: this.form.value.unit || null,
      expirationDate: this.form.value.expirationDate ? new Date(this.form.value.expirationDate).toISOString() : null,
    };

    this.pantryService.update(this.selectedId, datos).subscribe({
      next: () => {
        this.isSaving = false;
        this.isModalOpen = false;
        this.actualizarVista();
        this.cargarDatos();
      },
      error: () => {
        this.isSaving = false;
        this.actualizarVista();
      },
    });
  }

  consumir(item: PantryItemDto): void {
    if (!item.id) {
      return;
    }
    this.pantryService.consume(item.id).subscribe({
      next: () => {
        this.cargarDatos();
      },
    });
  }

  eliminar(item: PantryItemDto): void {
    if (!item.id) {
      return;
    }
    const itemId = item.id;
    this.confirmationService
      .warn('::Pantry:DeleteConfirmation', '::Pantry:AreYouSure')
      .subscribe((status) => {
        if (status === Confirmation.Status.confirm) {
          this.pantryService.delete(itemId).subscribe({
            next: () => {
              this.cargarDatos();
            },
          });
        }
      });
  }
}
