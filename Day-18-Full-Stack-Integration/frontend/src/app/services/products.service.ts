import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  ApiResponse,
  Product,
  ProductInput,
  ProductPage,
} from '../models/product.model';

@Injectable({ providedIn: 'root' })
export class ProductsService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/products`;

  getProducts(page: number, limit: number): Observable<ProductPage> {
    return this.http
      .get<ApiResponse<Product[]>>(this.baseUrl, {
        params: { page, limit },
      })
      .pipe(
        map((response) => ({
          products: response.data,
          ...response.meta!.pagination,
        })),
      );
  }

  getProduct(id: number): Observable<Product> {
    return this.http.get<ApiResponse<Product>>(`${this.baseUrl}/${id}`).pipe(
      map((response) => response.data),
    );
  }

  createProduct(product: ProductInput): Observable<Product> {
    return this.http
      .post<ApiResponse<Product>>(this.baseUrl, product)
      .pipe(map((response) => response.data));
  }

  updateProduct(id: number, product: ProductInput): Observable<Product> {
    return this.http
      .put<ApiResponse<Product>>(`${this.baseUrl}/${id}`, product)
      .pipe(map((response) => response.data));
  }

  deleteProduct(id: number): Observable<Product> {
    return this.http
      .delete<ApiResponse<Product>>(`${this.baseUrl}/${id}`)
      .pipe(map((response) => response.data));
  }
}
