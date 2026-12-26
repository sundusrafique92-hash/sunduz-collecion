import { useState } from 'react';
import { ImageOff } from 'lucide-react';
import { Product } from '../types';

interface ProductVisualProps {
  product: Product;
  className?: string;
}

export function ProductVisual({ product, className = '' }: ProductVisualProps) {
  const [imageError, setImageError] = useState(false);

  if (product.imageDataUrl && !imageError) {
    return (
      <img
        src={product.imageDataUrl}
        alt={product.name}
        referrerPolicy="no-referrer"
        onError={() => setImageError(true)}
        className={`h-full w-full object-cover ${className}`}
      />
    );
  }

  return (
    <div
      className="flex h-full w-full flex-col items-center justify-center bg-[#f7f0e1] p-4 text-center"
      role="img"
      aria-label={`${product.name} image placeholder`}
    >
      <ImageOff className="h-6 w-6 text-[#c99d28]" strokeWidth={1.5} aria-hidden="true" />
      <p className="mt-2 line-clamp-1 font-serif text-sm font-medium text-[#7c590f]">
        {product.name}
      </p>
      <p className="mt-0.5 text-[10px] tracking-wide text-[#7c6d54]">No image uploaded</p>
    </div>
  );
}
