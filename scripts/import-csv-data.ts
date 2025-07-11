import { createReadStream } from 'fs';
import { parse } from 'csv-parse';
import { db } from '../server/db';
import { pointsOfInterest } from '../shared/schema';
import type { InsertPOI } from '../shared/schema';

async function importCSVData() {
  console.log('Starting CSV data import...');
  
  const csvFilePath = './attached_assets/data_table_1752226167306.csv';
  const records: any[] = [];
  
  // Read and parse CSV file
  const parser = createReadStream(csvFilePath)
    .pipe(parse({
      columns: true,
      skip_empty_lines: true,
      trim: true,
      bom: true // Handle BOM if present
    }));

  parser.on('readable', function() {
    let record;
    while (record = parser.read()) {
      records.push(record);
    }
  });

  parser.on('error', function(err) {
    console.error('CSV parsing error:', err);
  });

  parser.on('end', async function() {
    console.log(`Parsed ${records.length} records from CSV`);
    
    // Clear existing POI data
    console.log('Clearing existing POI data...');
    await db.delete(pointsOfInterest);
    
    // Process and batch insert new data
    let successCount = 0;
    let errorCount = 0;
    const batchSize = 50; // Insert in batches for better performance
    const batches: InsertPOI[][] = [];
    let currentBatch: InsertPOI[] = [];
    
    for (const record of records) {
      try {
        // Parse coordinates
        const lat = parseFloat(record.lat);
        const lng = parseFloat(record.lon);
        
        // Skip records with invalid coordinates
        if (isNaN(lat) || isNaN(lng)) {
          console.warn(`Skipping record with invalid coordinates: ${record.name}`);
          errorCount++;
          continue;
        }
        
        // Prepare POI data
        const poiData: InsertPOI = {
          name: record.name || 'Unknown',
          type: record.type || 'poi',
          lat: lat.toString(),
          lng: lng.toString(),
          address: record.address || '',
          description: record.description || record.summary || '',
          category: record.category || record.type || 'general',
          tags: record.tag ? record.tag.split(' ') : [],
          metadata: {
            tel: record.tel || '',
            link: record.link || '',
            source_file: record.source_file || '',
            source_type: record.source_type || 'csv_import'
          }
        };
        
        currentBatch.push(poiData);
        
        // When batch is full, add to batches array
        if (currentBatch.length >= batchSize) {
          batches.push([...currentBatch]);
          currentBatch = [];
        }
        
      } catch (error) {
        console.error(`Error processing record ${record.name}:`, error);
        errorCount++;
      }
    }
    
    // Add remaining records to batches
    if (currentBatch.length > 0) {
      batches.push(currentBatch);
    }
    
    // Insert batches
    console.log(`Inserting ${batches.length} batches...`);
    for (let i = 0; i < batches.length; i++) {
      try {
        await db.insert(pointsOfInterest).values(batches[i]);
        successCount += batches[i].length;
        console.log(`Inserted batch ${i + 1}/${batches.length} (${successCount} records total)`);
      } catch (error) {
        console.error(`Error inserting batch ${i + 1}:`, error);
        errorCount += batches[i].length;
      }
    }
    
    console.log(`\nImport completed:`);
    console.log(`- Successfully imported: ${successCount} records`);
    console.log(`- Errors: ${errorCount} records`);
    console.log(`- Total processed: ${records.length} records`);
    
    process.exit(0);
  });
}

// Run the import
importCSVData().catch(error => {
  console.error('Import failed:', error);
  process.exit(1);
});