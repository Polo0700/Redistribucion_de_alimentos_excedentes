<?php

return [

    /*
    |--------------------------------------------------------------------------
    | URL del cliente (Vite)
    |--------------------------------------------------------------------------
    | Se usa para armar success_url y cancel_url de Stripe Checkout. En
    | producción apunta al dominio de Vercel.
    */

    'url' => rtrim(env('FRONTEND_URL', 'http://localhost:5173'), '/'),

];
