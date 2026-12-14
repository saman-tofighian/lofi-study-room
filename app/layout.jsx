import 'vazirmatn/Vazirmatn-Variable-font-face.css';
import './globals.css';

export const metadata = {
  title: 'اتاق مطالعه‌ی لوفی | پومودورو سه‌بعدی',
  description: 'یه اتاق مطالعه‌ی سه‌بعدی و دنج با تایمر پومودورو، موسیقی لوفی، باران، چرخه‌ی روز و شب و یه گربه‌ی خواب‌آلود.',
  openGraph: { title: 'اتاق مطالعه‌ی لوفی ☕', description: 'تایمر پومودورو توی یه اتاق سه‌بعدی و دنج', type: 'website', locale: 'fa_IR' },
};
export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#0B0710' };

export default function RootLayout({ children }) {
  return (
    <html lang="fa" dir="rtl">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
