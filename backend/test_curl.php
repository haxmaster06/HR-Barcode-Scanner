<?php
$ch = curl_init();
curl_setopt($ch, CURLOPT_URL, 'http://localhost:7100/api/apply/IT-2026-FSD');
curl_setopt($ch, CURLOPT_POST, 1);

file_put_contents('dummy1.jpg', 'fake123');
file_put_contents('cert1.pdf', 'fake123');
file_put_contents('cert2.pdf', 'fake123');

$post = [
    'name' => 'Test User',
    'email' => 'test@test.com',
    'phone' => '08123456789',
    'address' => 'Test Address',
    'birth_place' => 'Test Place',
    'birth_date' => '2000-01-01',
    'education' => 'S1',
    'graduation_major' => 'CS',
    'experience_years' => 'entry',
    'photo_ktp' => new CURLFile('dummy1.jpg', 'image/jpeg', 'dummy1.jpg'),
    'photo_self' => new CURLFile('dummy1.jpg', 'image/jpeg', 'dummy1.jpg'),
    'document_sertifikat[0]' => new CURLFile('cert1.pdf', 'application/pdf', 'cert1.pdf'),
    'document_sertifikat[1]' => new CURLFile('cert2.pdf', 'application/pdf', 'cert2.pdf')
];

curl_setopt($ch, CURLOPT_POSTFIELDS, $post);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);

$response = curl_exec($ch);
echo "HTTP: " . curl_getinfo($ch, CURLINFO_HTTP_CODE) . PHP_EOL;
echo $response;
curl_close($ch);
