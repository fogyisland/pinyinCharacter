import { Suspense } from 'react';
import type { Metadata } from 'next';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { PageContainer } from '@/components/common/PageContainer';
import { VerifyClient } from './VerifyClient';

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function VerifyEmailPage() {
  return (
    <>
      <Header />
      <PageContainer>
        <Suspense fallback={null}>
          <VerifyClient />
        </Suspense>
      </PageContainer>
      <Footer />
    </>
  );
}
