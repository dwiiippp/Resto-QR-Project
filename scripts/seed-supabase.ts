import { getServiceClient } from '../lib/supabase';
import QRCode from 'qrcode';

async function seed() {
  const supabase = getServiceClient();

  console.log('Seeding restaurant...');
  const { data: rest, error: restError } = await supabase
    .from('restaurants')
    .insert({ name: 'Demo Restaurant', description: 'Restaurant POS Demo' })
    .select()
    .single();

  if (restError) throw restError;

  console.log('Generating tables...');
  for (let i = 1; i <= 10; i++) {
    const tableUrl = `https://qr-pos-restaurant.vercel.app/table/${rest.id}_${i}`; // Mock table URL
    const dataUrl = await QRCode.toDataURL(tableUrl);
    
    const { error: tableError } = await supabase
      .from('tables')
      .insert({
        restaurant_id: rest.id,
        table_number: i,
        qr_code_data_url: dataUrl
      });

    if (tableError) console.error(`Table ${i} error:`, tableError);
    else console.log(`Table ${i} seeded.`);
  }

  console.log('Seeding complete.');
}

seed().catch(console.error);
