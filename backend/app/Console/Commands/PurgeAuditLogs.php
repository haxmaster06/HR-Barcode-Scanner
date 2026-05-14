<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\AuditLog;
use Carbon\Carbon;

class PurgeAuditLogs extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'audit:purge {--days=30 : Number of days to retain}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Purge old audit logs beyond the retention period';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $days = (int) $this->option('days');
        $date = Carbon::now()->subDays($days);
        
        $this->info("Purging audit logs older than {$days} days ({$date->toDateString()})...");
        
        $count = AuditLog::where('created_at', '<', $date)->delete();
        
        $this->info("Successfully deleted {$count} old audit logs.");
    }
}
