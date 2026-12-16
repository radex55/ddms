<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('peralatan', function (Blueprint $table) {
            $table->id();
            $table->foreignId('perangkat_daerah_id')
                ->constrained('perangkat_daerah')
                ->restrictOnDelete();
            $table->foreignId('kategori_id')
                ->constrained('kategori')
                ->restrictOnDelete();
            $table->string('kode', 50);
            $table->string('nama', 150);
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->unique(['perangkat_daerah_id', 'kode'], 'peralatan_tenant_kode_unique');
            $table->index(['perangkat_daerah_id', 'kategori_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('peralatan');
    }
};
