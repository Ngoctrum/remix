import { describe, expect, it } from 'vitest';
import { hmacSHA256, payOSSignatureData, paymentRequestSignatureData, verifyPayOSSignature } from '../../supabase/functions/_shared/payos';

const checksumKey = '1a54716c8f0efb2744fb28b6e38b25da7f67a925d98bc1c18bd8faaecadd7675';
const officialWebhookData = {
  orderCode: 123,
  amount: 3000,
  description: 'VQRIO123',
  accountNumber: '12345678',
  reference: 'TF230204212323',
  transactionDateTime: '2023-02-04 18:25:00',
  currency: 'VND',
  paymentLinkId: '124c33293c43417ab7879e14c8d9eb18',
  code: '00',
  desc: 'Thành công',
  counterAccountBankId: '',
  counterAccountBankName: '',
  counterAccountName: '',
  counterAccountNumber: '',
  virtualAccountName: '',
  virtualAccountNumber: '',
};

describe('PayOS signatures', () => {
  it('accepts the official webhook example from the PayOS documentation', async () => {
    await expect(verifyPayOSSignature(
      officialWebhookData,
      '412e915d2871504ed31be63c8f62a149a4410d34c4c42affc9006ef9917eaa03',
      checksumKey,
    )).resolves.toBe(true);
  });

  it('rejects a webhook when the paid amount was changed', async () => {
    await expect(verifyPayOSSignature(
      { ...officialWebhookData, amount: 3001 },
      '412e915d2871504ed31be63c8f62a149a4410d34c4c42affc9006ef9917eaa03',
      checksumKey,
    )).resolves.toBe(false);
  });

  it('sorts webhook fields alphabetically and keeps Vietnamese text unchanged', async () => {
    expect(payOSSignatureData({ orderCode: 123, amount: 3000, desc: 'Thành công' }))
      .toBe('amount=3000&desc=Thành công&orderCode=123');
    await expect(hmacSHA256(payOSSignatureData(officialWebhookData), checksumKey))
      .resolves.toBe('412e915d2871504ed31be63c8f62a149a4410d34c4c42affc9006ef9917eaa03');
  });

  it('uses the exact five-field payment request string required by PayOS', () => {
    expect(paymentRequestSignatureData({
      amount: 50000,
      cancelUrl: 'https://shop.example/topup?cancelled=1',
      description: 'NAPK7F2QX',
      orderCode: 123456,
      returnUrl: 'https://shop.example/topup',
    })).toBe('amount=50000&cancelUrl=https://shop.example/topup?cancelled=1&description=NAPK7F2QX&orderCode=123456&returnUrl=https://shop.example/topup');
  });
});
