import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { parse } from 'csv-parse/sync';
import { db } from '../server/db';
import { pointsOfInterest, type InsertPOI } from '../shared/schema';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function importPOIData() {
  try {
    // Read CSV file
    const csvPath = path.join(__dirname, '../attached_assets/data_table_1752220752869.csv');
    let csvContent = fs.readFileSync(csvPath, 'utf-8');
    
    // Remove BOM if present
    if (csvContent.charCodeAt(0) === 0xFEFF) {
      csvContent = csvContent.slice(1);
    }
    
    // Parse CSV
    const records = parse(csvContent, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
      quote: '"',
      escape: '"',
      relax_quotes: true,
    });

    console.log(`Found ${records.length} records to import`);

    // Process each record
    const poiRecords: InsertPOI[] = [];
    
    for (const record of records) {
      const poiRecord: InsertPOI = {
        name: record.name || '',
        type: record.type || '',
        lat: record.lat && record.lat !== '' ? record.lat : null,
        lng: record.lon && record.lon !== '' ? record.lon : null,
        address: record.address || null,
        tel: record.tel || null,
        category: record.category || null,
        link: record.link || null,
        tags: record.tag || null,
        description: record.description || null,
        summary: record.summary || null,
        sourceFile: record.source_file || null,
        sourceType: record.source_type || null,
      };
      
      // Only add records with valid coordinates for POI type
      if (poiRecord.type === 'poi' && (!poiRecord.lat || !poiRecord.lng)) {
        console.log(`Skipping POI ${poiRecord.name} - missing coordinates`);
        continue;
      }
      
      poiRecords.push(poiRecord);
    }

    // Clear existing POI data
    await db.delete(pointsOfInterest);
    console.log('Cleared existing POI data');

    // Insert new data in batches
    const batchSize = 50;
    for (let i = 0; i < poiRecords.length; i += batchSize) {
      const batch = poiRecords.slice(i, i + batchSize);
      await db.insert(pointsOfInterest).values(batch);
      console.log(`Imported batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(poiRecords.length / batchSize)}`);
    }

    console.log(`Successfully imported ${poiRecords.length} POI records`);
    
    // Show summary
    const summary = await db.select().from(pointsOfInterest);
    const poiCount = summary.filter(p => p.type === 'poi').length;
    const wikiCount = summary.filter(p => p.type === 'wikipedia').length;
    
    console.log(`Import Summary:`);
    console.log(`- POI entries: ${poiCount}`);
    console.log(`- Wikipedia entries: ${wikiCount}`);
    console.log(`- Total entries: ${summary.length}`);
    
  } catch (error) {
    console.error('Error importing POI data:', error);
    process.exit(1);
  }
}

// Run the import
importPOIData().then(() => {
  console.log('POI data import completed successfully');
  process.exit(0);
});