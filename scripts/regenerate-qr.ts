import { getServiceClient } from '../lib/supabase';
import QRCode from 'qrcode';

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://qr-pos-restaurant.vercel.app';

async function regenerateQR() {
  const supabase = getServiceClient();

  const { data: tables, error } = await supabase
    .from('tables')
    .select('*')
    .order('table_number');

  if (error) throw error;

  console.log(`Regenerating QR codes for ${tables.length} tables...`);

  for (const table of tables) {
    const tableUrl = `${APP_URL}/table/${table.id}`;
    const dataUrl = await QRCode.toDataURL(tableUrl);

    const { error: updateError } = await supabase
      .from('tables')
      .update({ qr_code_data_url: dataUrl })
      .eq('id', table.id);

    if (updateError) {
      console.error(`Table ${table.table_number} error:`, updateError);
    } else {
      console.log(`Table ${table.table_number} updated: ${tableUrl}`);
    }
  }

  console.log('QR regeneration complete.');
}

regenerateQR().catch((err) => {
  console.error(err);
  process.exit(1);
});
