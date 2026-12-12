// @vitest-environment jsdom
/// <reference types="vite/client" />
import '@angular/compiler';
import 'zone.js';
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { of, Subject, throwError } from 'rxjs';
import { CommonModule } from '@angular/common';
import {
  NO_ERRORS_SCHEMA,
  Pipe,
  PipeTransform,
  ɵresolveComponentResources as resolveComponentResources,
} from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { PagedResultDto } from '@abp/ng.core';
import { Confirmation, ConfirmationService } from '@abp/ng.theme.shared';
import { PantryComponent } from './pantry.component';
import { PantryItemDto } from '../proxy/pantry/models';
import { PantryItemService } from '../proxy/pantry/pantry-item.service';
import pantryTemplateHtml from './pantry.component.html?raw';

const esTexts: Record<string, string> = {
  '::Pantry:MyPantry': 'Mi Despensa',
  '::Pantry:Loading': 'Cargando despensa...',
  '::Pantry:Empty': 'No tienes productos en tu despensa.',
  '::Pantry:Error': 'No se pudo cargar la despensa.',
  '::Pantry:Retry': 'Reintentar',
  '::Pantry:ProductName': 'Producto',
  '::Pantry:ExpirationDate': 'Vencimiento',
  '::Pantry:Quantity': 'Cantidad',
  '::Pantry:Unit': 'Unidad',
  '::Pantry:Status': 'Estado',
  '::Pantry:Actions': 'Acciones',
  '::Pantry:Consumed': 'Consumido',
  '::Pantry:Active': 'Activo',
  '::Pantry:NotSpecified': 'Sin especificar',
  '::Pantry:Edit': 'Editar',
  '::Pantry:Consume': 'Consumir',
  '::Pantry:Delete': 'Eliminar',
  '::Pantry:Save': 'Guardar',
  '::Pantry:Cancel': 'Cancelar',
  '::Pantry:QuantityCannotBeNegative': 'La cantidad no puede ser negativa',
  '::Pantry:UnitTooLong': 'La unidad es demasiado larga',
  '::Pantry:InvalidDate': 'La fecha no es válida',
};

@Pipe({
  name: 'abpLocalization',
  standalone: true,
})
class MockLocalizationPipe implements PipeTransform {
  transform(key: string): string {
    return esTexts[key] ?? key;
  }
}

describe('PantryComponent', () => {
  let fixture: ComponentFixture<PantryComponent>;
  let component: PantryComponent;
  let mockPantryService: any;
  let mockConfirmationService: any;

  const fakeItems: PantryItemDto[] = [
    {
      id: '1',
      userId: 'u1',
      productId: 'p1',
      productName: 'Leche',
      status: 1,
      expirationDate: '2026-11-20T00:00:00Z',
      quantity: 2,
      unit: 'Litros',
    },
  ];

  beforeAll(async () => {
    await resolveComponentResources(async () => pantryTemplateHtml);
    TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
  });

  beforeEach(async () => {
    mockPantryService = {
      getList: vi.fn().mockReturnValue(of({ items: fakeItems, totalCount: 1 })),
      update: vi.fn().mockReturnValue(of(fakeItems[0])),
      consume: vi.fn().mockReturnValue(of(fakeItems[0])),
      delete: vi.fn().mockReturnValue(of(undefined)),
    };

    mockConfirmationService = {
      warn: vi.fn().mockReturnValue(of(Confirmation.Status.confirm)),
    };

    await TestBed.configureTestingModule({
      imports: [PantryComponent],
      providers: [
        { provide: PantryItemService, useValue: mockPantryService },
        { provide: ConfirmationService, useValue: mockConfirmationService },
      ],
    })
      .overrideComponent(PantryComponent, {
        set: {
          template: pantryTemplateHtml,
          templateUrl: undefined,
          imports: [CommonModule, ReactiveFormsModule, MockLocalizationPipe],
          schemas: [NO_ERRORS_SCHEMA],
        },
      })
      .compileComponents();

    fixture = TestBed.createComponent(PantryComponent);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('debe mostrar el estado de carga y no mostrar el mensaje de lista vacia mientras la respuesta del listado esta pendiente', () => {
    const respuestaPendiente$ = new Subject<PagedResultDto<PantryItemDto>>();
    mockPantryService.getList.mockReturnValue(respuestaPendiente$.asObservable());

    component.crearFormulario();
    component.cargarDatos();
    fixture.detectChanges();

    const dom: HTMLElement = fixture.nativeElement;
    expect(component.isLoading).toBe(true);
    expect(component.hasError).toBe(false);
    expect(component.items.length).toBe(0);
    expect(dom.querySelector('.spinner-border')).not.toBeNull();
    expect(dom.textContent).toContain('Cargando despensa...');
    expect(dom.querySelector('.alert-info')).toBeNull();
    expect(dom.textContent).not.toContain('No tienes productos en tu despensa.');
    expect(dom.querySelector('.alert-danger')).toBeNull();
    expect(dom.querySelector('table')).toBeNull();

    respuestaPendiente$.next({ items: [], totalCount: 0 });
    respuestaPendiente$.complete();
    fixture.detectChanges();

    expect(component.isLoading).toBe(false);
    expect(dom.querySelector('.spinner-border')).toBeNull();
    expect(dom.textContent).not.toContain('Cargando despensa...');
    expect(dom.querySelector('.alert-info')).not.toBeNull();
    expect(dom.textContent).toContain('No tienes productos en tu despensa.');
  });

  it('debe iniciar y cargar la lista de items correctamente (estado con resultados)', () => {
    fixture.detectChanges();

    const dom: HTMLElement = fixture.nativeElement;
    expect(component.isLoading).toBe(false);
    expect(component.hasError).toBe(false);
    expect(component.items.length).toBe(1);
    expect(component.items[0].productName).toBe('Leche');
    expect(dom.querySelector('table')).not.toBeNull();
    expect(dom.textContent).toContain('Leche');
    expect(dom.querySelector('.spinner-border')).toBeNull();
    expect(dom.querySelector('.alert-info')).toBeNull();
  });

  it('debe manejar el estado de lista vacia', () => {
    mockPantryService.getList.mockReturnValue(of({ items: [], totalCount: 0 }));

    fixture.detectChanges();

    const dom: HTMLElement = fixture.nativeElement;
    expect(component.isLoading).toBe(false);
    expect(component.hasError).toBe(false);
    expect(component.items.length).toBe(0);
    expect(dom.querySelector('.alert-info')).not.toBeNull();
    expect(dom.textContent).toContain('No tienes productos en tu despensa.');
    expect(dom.querySelector('.spinner-border')).toBeNull();
  });

  it('debe manejar el estado de error cuando falla el backend', () => {
    mockPantryService.getList.mockReturnValue(throwError(() => new Error('Error de servidor')));

    fixture.detectChanges();

    const dom: HTMLElement = fixture.nativeElement;
    expect(component.isLoading).toBe(false);
    expect(component.hasError).toBe(true);
    expect(component.items.length).toBe(0);
    expect(dom.querySelector('.alert-danger')).not.toBeNull();
    expect(dom.textContent).toContain('No se pudo cargar la despensa.');
    expect(dom.textContent).toContain('Reintentar');
  });

  it('debe cargar la lista sin el manejo de errores predeterminado de ABP', () => {
    fixture.detectChanges();

    expect(mockPantryService.getList).toHaveBeenCalledWith(
      { skipCount: 0, maxResultCount: 100 },
      { skipHandleError: true },
    );
  });

  it('debe validar que la cantidad no sea negativa en el formulario de edicion', () => {
    fixture.detectChanges();
    component.abrirEditar(fakeItems[0]);

    component.form.patchValue({ quantity: -5 });
    expect(component.form.invalid).toBe(true);
    expect(component.form.get('quantity')?.errors?.['min']).toBeTruthy();

    component.guardar();
    expect(mockPantryService.update).not.toHaveBeenCalled();
  });

  it('debe validar que la fecha de vencimiento sea valida en el formulario de edicion', () => {
    fixture.detectChanges();
    component.abrirEditar(fakeItems[0]);

    component.form.patchValue({ expirationDate: '2026-02-30' });
    expect(component.form.invalid).toBe(true);
    expect(component.form.get('expirationDate')?.errors?.['invalidDate']).toBeTruthy();

    component.guardar();
    expect(mockPantryService.update).not.toHaveBeenCalled();
  });

  it('debe permitir guardar cuando los datos de edicion son validos', () => {
    fixture.detectChanges();
    component.abrirEditar(fakeItems[0]);

    component.form.patchValue({ quantity: 10, unit: 'Cajas' });
    expect(component.form.valid).toBe(true);

    component.guardar();
    expect(mockPantryService.update).toHaveBeenCalled();
  });

  it('debe eliminar el item si el usuario confirma', () => {
    fixture.detectChanges();
    mockConfirmationService.warn.mockReturnValue(of(Confirmation.Status.confirm));

    component.eliminar(fakeItems[0]);

    expect(mockPantryService.delete).toHaveBeenCalledWith('1');
  });

  it('no debe eliminar el item si el usuario cancela la confirmacion', () => {
    fixture.detectChanges();
    mockConfirmationService.warn.mockReturnValue(of(Confirmation.Status.reject));

    component.eliminar(fakeItems[0]);

    expect(mockPantryService.delete).not.toHaveBeenCalled();
  });
});
