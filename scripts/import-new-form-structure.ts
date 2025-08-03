#!/usr/bin/env tsx
/**
 * Import New 18-Section Form Structure
 * 
 * This script imports the new form structure from JSON files in the novoformulario folder
 * and creates the enhanced 18-section clinical assessment form.
 */

import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';

// Supabase configuration
const SUPABASE_URL = "https://ajieudppfbeouwdeeltu.supabase.co";
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || ""; // Service key needed for admin operations

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

interface SectionData {
  section_number: number;
  section_title: string;
  section_subtitle?: string;
  form_author: string;
  clinical_category?: string;
  assessment_type?: string;
  fields: FormField[];
}

interface FormField {
  field_order: number;
  field_type: string;
  label: string;
  placeholder?: string;
  required: boolean;
  options?: any;
  validation?: any;
  grid_options?: any;
  description?: string;
  clinical_importance?: string;
}

async function importFormStructure() {
  console.log('🚀 Starting import of 18-section form structure...');
  
  const sectionFiles = fs.readdirSync('./novoformulario')
    .filter(file => file.endsWith('.json'))
    .sort();

  console.log(`📁 Found ${sectionFiles.length} section files to import`);

  let importedSections = 0;
  let importedFields = 0;

  for (const file of sectionFiles) {
    try {
      const filePath = path.join('./novoformulario', file);
      const sectionData: SectionData = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      
      console.log(`\n📄 Processing ${file}...`);
      console.log(`   Section ${sectionData.section_number}: ${sectionData.section_title}`);

      // Insert/update form page
      const { data: pageData, error: pageError } = await supabase
        .from('form_pages')
        .upsert({
          page_number: sectionData.section_number,
          title: sectionData.section_title,
          description: sectionData.section_subtitle || sectionData.section_title,
          section_number: sectionData.section_number,
          section_subtitle: sectionData.section_subtitle,
          form_author: sectionData.form_author,
          clinical_category: sectionData.clinical_category,
          assessment_type: sectionData.assessment_type,
          ai_model: 'gpt-4',
          ai_temperature: 0.7
        }, {
          onConflict: 'page_number'
        })
        .select()
        .single();

      if (pageError) {
        console.error(`❌ Error inserting page ${sectionData.section_number}:`, pageError);
        continue;
      }

      console.log(`   ✅ Page created/updated: ${pageData.id}`);

      // Insert fields for this section
      let sectionFieldCount = 0;
      for (const field of sectionData.fields) {
        const { error: fieldError } = await supabase
          .from('form_fields')
          .upsert({
            page_id: pageData.id,
            field_order: field.field_order,
            field_type: field.field_type,
            label: field.label,
            placeholder: field.placeholder,
            required: field.required,
            options: field.options,
            validation: field.validation,
            grid_options: field.grid_options,
            description: field.description,
            clinical_importance: field.clinical_importance
          }, {
            onConflict: 'page_id,field_order'
          });

        if (fieldError) {
          console.error(`❌ Error inserting field ${field.field_order}:`, fieldError);
        } else {
          sectionFieldCount++;
          importedFields++;
        }
      }

      console.log(`   📝 Imported ${sectionFieldCount} fields`);
      importedSections++;

    } catch (error) {
      console.error(`❌ Error processing ${file}:`, error);
    }
  }

  console.log(`\n🎉 Import completed!`);
  console.log(`   📊 Sections imported: ${importedSections}`);
  console.log(`   📝 Fields imported: ${importedFields}`);
  
  // Verify import
  await verifyImport();
}

async function verifyImport() {
  console.log('\n🔍 Verifying import...');
  
  const { data: pages, error } = await supabase
    .from('form_pages')
    .select(`
      page_number,
      title,
      section_number,
      form_fields(count)
    `)
    .order('page_number');

  if (error) {
    console.error('❌ Error verifying import:', error);
    return;
  }

  console.log('\n📋 Current form structure:');
  pages?.forEach(page => {
    console.log(`   Section ${page.section_number || page.page_number}: ${page.title} (${page.form_fields?.[0]?.count || 0} fields)`);
  });
}

// Run the import
if (require.main === module) {
  importFormStructure().catch(console.error);
}

export { importFormStructure };
