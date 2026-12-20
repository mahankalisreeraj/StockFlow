const bcrypt = require('bcrypt');
const pool = require('../config/db');
const readline = require('readline');

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

rl.question('Enter new Admin password: ', async (password) => {
    try {
        const passwordHash = await bcrypt.hash(String(password), 12);

        const result = await pool.query(
            `UPDATE users
             SET password_hash = $1
             WHERE user_id = $2
             RETURNING user_id, email, role`,
            [passwordHash, 1]
        );

        if (result.rows.length === 0) {
            console.log('Admin account not found.');
        } else {
            console.log('Admin password updated successfully!');
            console.log(result.rows[0]);
        }
    } catch (error) {
        console.error('Error updating password:', error.message);
    } finally {
        rl.close();
        await pool.end();
    }
});
