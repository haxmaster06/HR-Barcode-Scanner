<?php

namespace App\Console\Commands;

use App\Events\ApplicantApplied;
use App\Models\Applicant;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;

#[Signature('app:test-applicant-event')]
#[Description('Bypass the UI and directly test broadcasting Reverb websocket notification')]
class TestApplicantEvent extends Command
{
    /**
     * Execute the console command.
     */
    public function handle()
    {
        $applicant = \App\Models\Applicant::with('campaign')->latest()->first();

        if (!$applicant) {
            $this->error('No applicant found in the database. Please create one first.');
            return;
        }

        $this->info("Firing ApplicantApplied event for: {$applicant->name}");
        
        // Save Notification to Database to simulate the whole unified flow
        \App\Models\Notification::create([
            'type'    => 'applicant_applied',
            'title'   => 'Kandidat Baru',
            'message' => "{$applicant->name} mendaftar untuk {$applicant->campaign->title}.",
            'data'    => ['applicant_id' => $applicant->id, 'campaign_id' => $applicant->campaign_id],
        ]);

        event(new ApplicantApplied($applicant));

        $this->info('Event successfully fired. Check your frontend Dashboard!');
    }
}
