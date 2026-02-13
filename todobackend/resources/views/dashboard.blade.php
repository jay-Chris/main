<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Dashboard</title>
    <style>
        body { font-family: Arial, Helvetica, sans-serif; padding: 2rem; background: #f3f4f6; }
        .card { background: white; padding: 1rem; border-radius: 8px; margin-bottom: 1rem; box-shadow: 0 1px 3px rgba(0,0,0,0.06); }
        .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1rem; }
        h1 { margin-bottom: 1rem; }
        .muted { color: #666; font-size: 0.9rem; }
    </style>
</head>
<body>
    <h1>Dashboard</h1>

    <div class="grid">
        <div class="card">
            <h3>Total Todos</h3>
            <p><strong>{{ $total }}</strong></p>
        </div>
        <div class="card">
            <h3>Completed</h3>
            <p><strong>{{ $completed }}</strong></p>
        </div>
        <div class="card">
            <h3>Pending</h3>
            <p><strong>{{ $pending }}</strong></p>
        </div>
    </div>

    <div class="card" style="margin-top:1rem;">
        <h3>Recent Todos</h3>
        @if ($recent->count())
            <ul>
                @foreach ($recent as $t)
                    <li>
                        <strong>{{ $t->title }}</strong> - <span class="muted">{{ $t->created_at }}</span>
                        <div class="muted">{{ 
                            Str::limit($t->description ?? '', 80) }}</div>
                    </li>
                @endforeach
            </ul>
        @else
            <p class="muted">No recent todos.</p>
        @endif
    </div>
</body>
</html>