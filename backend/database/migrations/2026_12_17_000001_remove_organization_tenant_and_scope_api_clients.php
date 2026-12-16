<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('peralatan', function (Blueprint $table) {
            $table->dropForeign(['perangkat_daerah_id']);
            $table->dropUnique('peralatan_tenant_kode_unique');
            $table->dropIndex('peralatan_perangkat_daerah_id_kategori_id_index');
            $table->dropColumn('perangkat_daerah_id');
            $table->unique('kode', 'peralatan_kode_unique');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropForeign(['perangkat_daerah_id']);
            $table->dropColumn('perangkat_daerah_id');
        });

        Schema::table('api_clients', function (Blueprint $table) {
            $table->string('purpose', 32)->default('frontend_bff')->after('token_hash');
        });
    }

    public function down(): void
    {
        Schema::table('api_clients', function (Blueprint $table) {
            $table->dropColumn('purpose');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->foreignId('perangkat_daerah_id')
                ->nullable()
                ->constrained('perangkat_daerah')
                ->restrictOnDelete();
        });

        Schema::table('peralatan', function (Blueprint $table) {
            $table->dropUnique('peralatan_kode_unique');
            $table->foreignId('perangkat_daerah_id')
                ->nullable()
                ->after('id')
                ->constrained('perangkat_daerah')
                ->restrictOnDelete();
            $table->unique(['perangkat_daerah_id', 'kode'], 'peralatan_tenant_kode_unique');
            $table->index(['perangkat_daerah_id', 'kategori_id']);
        });
    }
};
