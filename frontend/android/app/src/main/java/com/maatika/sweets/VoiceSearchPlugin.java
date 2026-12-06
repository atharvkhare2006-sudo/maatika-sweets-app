package com.maatika.sweets;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.speech.RecognizerIntent;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.ArrayList;

@CapacitorPlugin(
        name = "VoiceSearch",
        permissions = {
            @Permission(alias = "microphone", strings = {Manifest.permission.RECORD_AUDIO})
        })
public class VoiceSearchPlugin extends Plugin {

    @PluginMethod
    public void startListening(PluginCall call) {
        if (getPermissionState("microphone") != PermissionState.GRANTED) {
            requestPermissionForAlias("microphone", call, "onMicPermission");
            return;
        }
        launchRecognizer(call);
    }

    @PermissionCallback
    private void onMicPermission(PluginCall call) {
        if (getPermissionState("microphone") == PermissionState.GRANTED) {
            launchRecognizer(call);
        } else {
            call.reject("Microphone permission is needed for voice search.");
        }
    }

    private void launchRecognizer(PluginCall call) {
        Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "en-IN");
        intent.putExtra(RecognizerIntent.EXTRA_PROMPT, "Speak sweet or snack name");
        try {
            startActivityForResult(call, intent, "onSpeechResult");
        } catch (ActivityNotFoundException ex) {
            call.reject("Speech recognition service unavailable on this device.");
        }
    }

    @ActivityCallback
    private void onSpeechResult(PluginCall call, ActivityResult result) {
        if (call == null) {
            return;
        }
        if (result.getResultCode() == Activity.RESULT_OK && result.getData() != null) {
            ArrayList<String> matches =
                    result.getData().getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
            String transcript =
                    matches != null && !matches.isEmpty() ? matches.get(0).trim() : "";
            JSObject ret = new JSObject();
            ret.put("transcript", transcript);
            ret.put("cancelled", false);
            call.resolve(ret);
            return;
        }
        if (result.getResultCode() == Activity.RESULT_CANCELED) {
            JSObject ret = new JSObject();
            ret.put("cancelled", true);
            call.resolve(ret);
            return;
        }
        call.reject("Could not hear voice clearly.");
    }
}
