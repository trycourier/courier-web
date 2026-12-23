import { describeLive, env, getClient } from './utils';

describeLive('BrandClient', () => {
  const courierClient = getClient();

  it('should fetch brand settings successfully', async () => {
    const brand = await courierClient.brands.getBrand({ brandId: env('BRAND_ID') });
    expect(brand.settings).toBeDefined();
  });
});
