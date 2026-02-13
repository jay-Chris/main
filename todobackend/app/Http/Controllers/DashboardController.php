<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Todo;

class DashboardController extends Controller
{
    public function index()
    {
        $total = Todo::count();
        $completed = Todo::where('completed', true)->count();
        $pending = $total - $completed;
        $recent = Todo::orderBy('created_at', 'desc')->take(5)->get();

        return view('dashboard', compact('total', 'completed', 'pending', 'recent'));
    }
}
