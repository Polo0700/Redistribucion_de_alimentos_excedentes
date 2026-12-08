<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class DonacionConfirmarRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // la autorización la aplica EnsureEsCliente
    }

    public function rules(): array
    {
        return [
            'session_id' => ['required', 'string', 'max:255'],
        ];
    }
}
