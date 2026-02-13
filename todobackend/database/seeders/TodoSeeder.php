<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use App\Models\User;
use App\Models\Todo;
use Illuminate\Support\Facades\Hash;

class TodoSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $user = User::create([
            'name' => 'Test User',
            'email' => 'test@example.com',
            'password' => Hash::make('password'),
        ]);

        Todo::create([
            'user_id' => $user->id,
            'title' => 'Buy groceries',
            'description' => 'Milk, bread, eggs',
            'completed' => false,
            'priority' => 'normal',
        ]);

        Todo::create([
            'user_id' => $user->id,
            'title' => 'Finish project',
            'description' => 'Complete the todo app',
            'completed' => false,
            'priority' => 'high',
        ]);

        Todo::create([
            'user_id' => $user->id,
            'title' => 'Call mom',
            'description' => 'Check in with family',
            'completed' => true,
            'priority' => 'low',
        ]);
    }
}
