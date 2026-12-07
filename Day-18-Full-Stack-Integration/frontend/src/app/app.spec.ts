import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AppComponent } from './app';
import { Product } from './models/product.model';

const product: Product = {
  id: 5,
  name: 'Desk lamp',
  description: 'Warm light',
  price: '24.50',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

function listResponse(products: Product[]) {
  return {
    success: true,
    data: products,
    meta: {
      pagination: {
        page: 1,
        limit: 8,
        total: products.length,
        totalPages: products.length === 0 ? 0 : 1,
      },
    },
  };
}

describe('AppComponent product workflow', () => {
  let http: HttpTestingController;
  let fixture: ReturnType<typeof TestBed.createComponent<AppComponent>>;
  let component: AppComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(AppComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    http.expectOne(
      (request) =>
        request.url === 'http://localhost:3000/api/products' &&
        request.params.get('page') === '1' &&
        request.params.get('limit') === '8',
    ).flush(listResponse([product]));
  });

  afterEach(() => http.verify());

  it('creates, edits, and deletes products through the API service', () => {
    component.productForm.setValue({
      name: 'Desk lamp',
      description: 'Warm light',
      price: 24.5,
    });
    component.saveProduct();
    const create = http.expectOne('http://localhost:3000/api/products');
    expect(create.request.method).toBe('POST');
    expect(create.request.body).toEqual({
      name: 'Desk lamp',
      description: 'Warm light',
      price: 24.5,
    });
    create.flush({ success: true, data: product });
    http.expectOne(
      (request) =>
        request.url === 'http://localhost:3000/api/products' &&
        request.method === 'GET',
    ).flush(listResponse([product]));

    component.editProduct(product);
    component.productForm.controls.name.setValue('Reading lamp');
    component.saveProduct();
    const update = http.expectOne('http://localhost:3000/api/products/5');
    expect(update.request.method).toBe('PUT');
    update.flush({ success: true, data: { ...product, name: 'Reading lamp' } });
    http.expectOne(
      (request) =>
        request.url === 'http://localhost:3000/api/products' &&
        request.method === 'GET',
    ).flush(listResponse([{ ...product, name: 'Reading lamp' }]));
    expect(component.formMessage()).toBe('Product updated.');

    vi.spyOn(window, 'confirm').mockReturnValue(true);
    component.deleteProduct(product);
    const deletion = http.expectOne('http://localhost:3000/api/products/5');
    expect(deletion.request.method).toBe('DELETE');
    deletion.flush({ success: true, data: product });
    http.expectOne(
      (request) =>
        request.url === 'http://localhost:3000/api/products' &&
        request.method === 'GET',
    ).flush(listResponse([]));
    expect(component.products()).toEqual([]);
  });

  it('does not send invalid product forms', () => {
    component.productForm.setValue({ name: ' ', description: '', price: 0 });
    component.saveProduct();
    expect(component.productForm.invalid).toBe(true);
    http.expectNone(
      (request) =>
        request.url === 'http://localhost:3000/api/products' &&
        request.method !== 'GET',
    );
  });

  it('validates that prices have no more than two decimal places', () => {
    component.productForm.setValue({
      name: 'Desk lamp',
      description: '',
      price: 1.234,
    });
    component.saveProduct();
    expect(component.priceControl.hasError('maxDecimalPlaces')).toBe(true);
    http.expectNone(
      (request) =>
        request.url === 'http://localhost:3000/api/products' &&
        request.method === 'POST',
    );
  });
});
