package com.rs4studio.data

import android.content.Context
import androidx.room.Dao
import androidx.room.Database
import androidx.room.Delete
import androidx.room.Entity
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.PrimaryKey
import androidx.room.Query
import androidx.room.Room
import androidx.room.RoomDatabase
import kotlinx.coroutines.flow.Flow

@Entity(tableName = "saved_faces")
data class SavedFaceEntity(
    @PrimaryKey val id: String,
    val templateId: String,
    val name: String,
    val category: String,
    val accentHex: String,
    val fontWeight: Int,
    val is24Hour: Boolean,
    val updatedAt: Long
)

@Entity(tableName = "export_history")
data class ExportRecordEntity(
    @PrimaryKey val id: String,
    val fileName: String,
    val faceName: String,
    val byteOrder: String,
    val payloadBytes: Int,
    val patchOffsetHex: String,
    val originalSha256: String,
    val patchedSha256: String,
    val createdAt: Long
)

@Entity(tableName = "device_profiles")
data class DeviceProfileEntity(
    @PrimaryKey val id: String,
    val profileName: String,
    val deviceFilter: String,
    // PLACEHOLDER UUIDs — replace with exact values captured from btsnoop_hci.log
    val serviceUuid: String,
    val writeCharUuid: String,
    val notifyCharUuid: String,
    val mtuSize: Int,
    val headerMagicHex: String,
    val previewOffsetHex: String,
    val cmdStartHex: String,
    val cmdChunkHex: String,
    val cmdEndHex: String,
    val cmdAbortHex: String,
    val maxRetries: Int,
    val ackTimeoutMs: Long
)

@Dao
interface StudioDao {
    @Query("SELECT * FROM saved_faces ORDER BY updatedAt DESC")
    fun observeSavedFaces(): Flow<List<SavedFaceEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertFace(face: SavedFaceEntity)

    @Delete
    suspend fun deleteFace(face: SavedFaceEntity)

    @Query("SELECT * FROM export_history ORDER BY createdAt DESC LIMIT 100")
    fun observeExports(): Flow<List<ExportRecordEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertExport(record: ExportRecordEntity)

    @Query("SELECT * FROM device_profiles")
    fun observeProfiles(): Flow<List<DeviceProfileEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertProfile(profile: DeviceProfileEntity)
}

@Database(
    entities = [SavedFaceEntity::class, ExportRecordEntity::class, DeviceProfileEntity::class],
    version = 1,
    exportSchema = false
)
abstract class Rs4StudioDatabase : RoomDatabase() {
    abstract fun studioDao(): StudioDao

    companion object {
        @Volatile
        private var instance: Rs4StudioDatabase? = null

        fun get(context: Context): Rs4StudioDatabase =
            instance ?: synchronized(this) {
                instance ?: Room.databaseBuilder(
                    context.applicationContext,
                    Rs4StudioDatabase::class.java,
                    "rs4_studio.db"
                ).build().also { instance = it }
            }
    }
}
