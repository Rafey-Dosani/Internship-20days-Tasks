import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { finalize } from 'rxjs';
import { Product, ProductInput } from './models/product.model';
import { ProductsService } from './services/products.service';

function twoDecimalPlaces(control: AbstractControl): ValidationErrors | null {
  const value = Number(control.value);
  return !Number.isFinite(value) || Number(value.toFixed(2)) === value
    ? null
    : { maxDecimalPlaces: true };
}

@Component({
  selector: 'app-root',
  imports: [CurrencyPipe, ReactiveFormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class AppComponent implements OnInit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly productsService = inject(ProductsService);
  private editingId: number | null = null;

  readonly products = signal<Product[]>([]);
  readonly page = signal(1);
  readonly limit = 8;
  readonly total = signal(0);
  readonly totalPages = signal(0);
  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly errorMessage = signal('');
  readonly formMessage = signal('');
  readonly editingName = signal('');

  readonly productForm = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    description: [''],
    price: [
      0,
      [
        Validators.required,
        Validators.min(0.01),
        Validators.max(99999999.99),
        twoDecimalPlaces,
      ],
    ],
  });

  ngOnInit(): void {
    this.loadProducts();
  }

  loadProducts(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.productsService
      .getProducts(this.page(), this.limit)
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (result) => {
          this.products.set(result.products);
          this.total.set(result.total);
          this.totalPages.set(result.totalPages);
        },
        error: (error: unknown) => this.errorMessage.set(this.readError(error)),
      });
  }

  saveProduct(): void {
    this.formMessage.set('');
    this.productForm.markAllAsTouched();
    if (this.productForm.invalid) return;

    const wasEditing = this.editingId !== null;
    const product: ProductInput = {
      name: this.productForm.controls.name.value.trim(),
      description: this.productForm.controls.description.value.trim(),
      price: Number(this.productForm.controls.price.value),
    };
    const request = this.editingId === null
      ? this.productsService.createProduct(product)
      : this.productsService.updateProduct(this.editingId, product);

    this.isSaving.set(true);
    request
      .pipe(finalize(() => this.isSaving.set(false)))
      .subscribe({
        next: () => {
          this.cancelEdit();
          this.formMessage.set(wasEditing ? 'Product updated.' : 'Product saved.');
          if (!wasEditing) this.page.set(1);
          this.loadProducts();
        },
        error: (error: unknown) => this.formMessage.set(this.readError(error)),
      });
  }

  editProduct(product: Product): void {
    this.editingId = product.id;
    this.editingName.set(product.name);
    this.formMessage.set('');
    this.productForm.setValue({
      name: product.name,
      description: product.description,
      price: Number(product.price),
    });
  }

  cancelEdit(): void {
    this.editingId = null;
    this.editingName.set('');
    this.productForm.reset({ name: '', description: '', price: 0 });
  }

  deleteProduct(product: Product): void {
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) return;

    this.errorMessage.set('');
    this.productsService.deleteProduct(product.id).subscribe({
      next: () => {
        if (this.editingId === product.id) this.cancelEdit();
        if (this.products().length === 1 && this.page() > 1) {
          this.page.update((currentPage) => currentPage - 1);
        }
        this.loadProducts();
      },
      error: (error: unknown) => this.errorMessage.set(this.readError(error)),
    });
  }

  changePage(nextPage: number): void {
    if (nextPage < 1 || nextPage > this.totalPages()) return;
    this.page.set(nextPage);
    this.loadProducts();
  }

  get isEditing(): boolean {
    return this.editingId !== null;
  }

  get nameControl() {
    return this.productForm.controls.name;
  }

  get priceControl() {
    return this.productForm.controls.price;
  }

  private readError(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 0) {
        return 'Cannot reach the product API. Check that the backend is running and CORS is configured.';
      }
      const body: unknown = error.error;
      if (
        typeof body === 'object' &&
        body !== null &&
        'error' in body &&
        typeof body.error === 'object' &&
        body.error !== null &&
        'message' in body.error &&
        typeof body.error.message === 'string'
      ) {
        return body.error.message;
      }
    }

    return 'The request could not be completed. Please try again.';
  }
}
