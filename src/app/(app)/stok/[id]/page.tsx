import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { formatDateTime, formatMoney } from "@/lib/money";
import { serializeProduct } from "@/lib/serialize";
import { ProductDetailForm } from "@/components/forms/product-detail-form";

export default async function ProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      stockMovements: { orderBy: { createdAt: "desc" }, take: 20 },
    },
  });

  if (!product) notFound();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">
          {product.code} — {product.name}
        </h1>
        <p className="text-slate-500">
          Stok: {product.quantity.toString()} {product.unit} | Fiyat: {formatMoney(product.unitPrice)}
        </p>
      </div>

      <ProductDetailForm product={serializeProduct(product)} />

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="mb-4 text-lg font-semibold">Stok Hareketleri</h2>
        {product.stockMovements.length === 0 ? (
          <p className="text-sm text-slate-500">Hareket yok.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left">
              <thead>
                <tr className="border-b border-slate-200 text-sm text-slate-500">
                  <th className="px-3 py-3">Tarih</th>
                  <th className="px-3 py-3">Tip</th>
                  <th className="px-3 py-3">Miktar</th>
                  <th className="px-3 py-3">Referans</th>
                  <th className="px-3 py-3">Açıklama</th>
                </tr>
              </thead>
              <tbody>
                {product.stockMovements.map((move) => (
                  <tr key={move.id} className="border-b border-slate-100">
                    <td className="px-3 py-4">{formatDateTime(move.createdAt)}</td>
                    <td className="px-3 py-4">{move.type}</td>
                    <td className="px-3 py-4">
                      {move.quantity.toString()} {product.unit}
                    </td>
                    <td className="px-3 py-4">{move.reference ?? "-"}</td>
                    <td className="px-3 py-4">{move.description ?? "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
