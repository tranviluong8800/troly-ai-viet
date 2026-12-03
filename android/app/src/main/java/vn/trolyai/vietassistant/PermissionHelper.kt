package vn.trolyai.vietassistant

import android.Manifest
import android.app.Activity
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import org.json.JSONObject

object PermissionHelper {

    const val REQUEST_CODE_CONTACTS_CALL = 2048

    val CONTACTS_CALL_PERMISSIONS: Array<String>
        get() = arrayOf(
            Manifest.permission.READ_CONTACTS,
            Manifest.permission.CALL_PHONE
        )

    fun isGranted(context: Context, permission: String): Boolean {
        return ContextCompat.checkSelfPermission(context, permission) ==
            PackageManager.PERMISSION_GRANTED
    }

    fun getContactsCallPermissionStatusJson(context: Context): String {
        val contactsGranted = isGranted(context, Manifest.permission.READ_CONTACTS)
        val callGranted = isGranted(context, Manifest.permission.CALL_PHONE)

        return JSONObject().apply {
            put("contacts", contactsGranted)
            put("call", callGranted)
            put("allGranted", contactsGranted && callGranted)
        }.toString()
    }

    fun requestContactsCallPermissions(activity: Activity) {
        val missing = CONTACTS_CALL_PERMISSIONS.filter { !isGranted(activity, it) }
        if (missing.isEmpty()) return

        val hasPermanentlyDenied = missing.any { perm ->
            !ActivityCompat.shouldShowRequestPermissionRationale(activity, perm)
        }

        if (hasPermanentlyDenied) {
            openAppPermissionSettings(activity)
            return
        }

        ActivityCompat.requestPermissions(
            activity,
            missing.toTypedArray(),
            REQUEST_CODE_CONTACTS_CALL
        )
    }

    fun openAppPermissionSettings(context: Context) {
        try {
            val intent = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
                data = Uri.fromParts("package", context.packageName, null)
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            context.startActivity(intent)
        } catch (_: Exception) {
        }
    }
}
