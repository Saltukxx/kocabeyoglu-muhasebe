import { PageHeader } from "@/components/ui/page-header";
import { SectionCard } from "@/components/ui/section-card";
import { Keyboard, RotateCcw, Server, Workflow } from "lucide-react";

const steps = [
  { icon: Workflow, title: "Günlük Akış", items: [
    "Ana sayfadan Satış veya Alış ile fiş oluşturun.",
    "Ödeme aldığınızda Tahsilat, ödeme yaptığınızda Ödeme kullanın.",
    "Stok sayımı sonrası ürün detayından Stok Düzelt yapın.",
    "Raporlar sayfasından ekstre ve özetleri PDF/CSV olarak indirin.",
  ]},
  { icon: Keyboard, title: "Klavye Kısayolları", items: [
    "Ctrl + S — Form kaydet (desteklenen sayfalarda)",
    "Enter — Autocomplete'te ilk sonucu seç",
  ]},
  { icon: RotateCcw, title: "Geri Alma", items: [
    "Ana sayfadaki son işlemlerden tahsilat/ödeme işlemlerini 5 dakika içinde geri alabilirsiniz.",
    "Fiş işlemleri de aynı süre içinde geri alınabilir.",
  ]},
  { icon: Server, title: "Sunucu Kurulumu (Docker VPS)", items: [
    "VPS'e projeyi kopyalayın ve .env.docker.example dosyasını .env yapın.",
    "docker compose up -d --build komutu ile uygulamayı başlatın.",
    "Tarayıcıdan http://sunucu-ip:8080/giris adresine gidin.",
    "Alan adı için Nginx/Caddy ile HTTPS reverse proxy kurun.",
  ]},
];

export default function HelpPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title="Kullanım Kılavuzu" description="Günlük işlemler için hızlı rehber" />

      {steps.map((section) => {
        const Icon = section.icon;
        return (
          <SectionCard key={section.title} title={section.title}>
            <div className="flex gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent">
                <Icon className="h-5 w-5" />
              </div>
              <ol className="list-decimal space-y-2 pl-5 text-foreground">
                {section.items.map((item) => (
                  <li key={item} className="text-muted">{item}</li>
                ))}
              </ol>
            </div>
          </SectionCard>
        );
      })}
    </div>
  );
}
