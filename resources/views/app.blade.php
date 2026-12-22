<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>Kopi Jago Keliling</title>
    @viteReactRefresh
    @vite(['resources/css/app.css', 'resources/js/app.jsx'])
    <link href="https://fonts.bunny.net/css?family=plus-jakarta-sans:400,500,600,700|spline-sans-mono:500" rel="stylesheet">
</head>
<body>
    <div id="app"></div>
</body>
</html>