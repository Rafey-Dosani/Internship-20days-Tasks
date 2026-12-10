export interface Product {
  id: number;
  name: string;
  description: string;
  price: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProductInput {
  name: string;
  description: string;
  price: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  meta?: {
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
}

export interface ProductPage {
  products: Product[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
