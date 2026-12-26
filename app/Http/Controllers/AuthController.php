<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
            'role' => ['required', Rule::in(['admin', 'petugas'])],
            'remember' => ['boolean'],
        ]);

        // Cookie "tetap masuk" berlaku 8 jam (480 menit).
        Auth::setRememberDuration(480);

        $credentials = [
            'email' => $data['email'],
            'password' => $data['password'],
            'role' => $data['role'],
            'active' => true,
        ];

        if (! Auth::attempt($credentials, $request->boolean('remember'))) {
            throw ValidationException::withMessages(['email' => 'Email, kata sandi, atau jenis akun salah.']);
        }

        $request->session()->regenerate();

        return $this->me($request);
    }

    public function me(Request $request)
    {
        $user = $request->user()->load('outlet:id,code,name');

        return response()->json($user->only('id', 'name', 'email', 'role', 'outlet'));
    }

    public function logout(Request $request)
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->noContent();
    }
}