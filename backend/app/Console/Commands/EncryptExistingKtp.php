<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Applicant;
use App\Services\KtpEncryptionService;
use Illuminate\Support\Facades\Storage;

class EncryptExistingKtp extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'ktp:encrypt-existing';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Encrypt all existing unencrypted KTP photos stored in public disk';

    /**
     * Execute the console command.
     */
    public function handle(KtpEncryptionService $ktpEncryption)
    {
        $this->info('Starting KTP encryption process...');
        
        $applicants = Applicant::whereNotNull('photo_ktp')->get();
        $count = 0;
        $failed = 0;
        
        $this->output->progressStart($applicants->count());

        foreach ($applicants as $applicant) {
            $path = $applicant->photo_ktp;
            
            // Check if it exists on public disk (meaning it's old and unencrypted)
            if (Storage::disk('public')->exists($path)) {
                try {
                    $contents = Storage::disk('public')->get($path);
                    
                    // Don't encrypt if it's already encrypted (starts with MAC/IV json, though Laravel handles it)
                    // We just encrypt it and save to local disk
                    $encrypted = \Illuminate\Support\Facades\Crypt::encryptString($contents);
                    
                    // Save to local disk
                    Storage::disk('local')->put($path, $encrypted);
                    
                    // Delete from public disk
                    Storage::disk('public')->delete($path);
                    
                    $count++;
                } catch (\Exception $e) {
                    $this->error("Failed to encrypt KTP for applicant ID {$applicant->id}: " . $e->getMessage());
                    $failed++;
                }
            }
            
            $this->output->progressAdvance();
        }

        $this->output->progressFinish();
        
        $this->info("Encryption complete. Successfully encrypted {$count} KTPs. Failed: {$failed}.");
    }
}
