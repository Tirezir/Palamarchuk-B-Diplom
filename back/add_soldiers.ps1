# Отримати токен
$loginResp = Invoke-WebRequest -Uri "http://localhost:8000/api/auth/login" -Method POST -ContentType "application/json" -Body '{"username":"admin","password":"admin123"}' -UseBasicParsing
$token = ($loginResp.Content | ConvertFrom-Json).access_token
$headers = @{"Authorization" = "Bearer $token"}

# Масив солдатів
$soldiers = @(
    @{full_name="Іванов Іван Іванович"; tab_num="001"; unit="1-й батальйон"; weapon_type="rifle"},
    @{full_name="Петров Петро Петрович"; tab_num="002"; unit="1-й батальйон"; weapon_type="rifle"},
    @{full_name="Сидоров Сидір Сидорович"; tab_num="003"; unit="1-й батальйон"; weapon_type="rifle"},
    @{full_name="Кравченко Роман Миколайович"; tab_num="004"; unit="2-й батальйон"; weapon_type="rifle"},
    @{full_name="Шевченко Олег Сергійович"; tab_num="005"; unit="2-й батальйон"; weapon_type="rifle"},
    @{full_name="Коваленко Максим Дмитрович"; tab_num="006"; unit="2-й батальйон"; weapon_type="rifle"},
    @{full_name="Нікітін Денис Олегович"; tab_num="007"; unit="3-й батальйон"; weapon_type="pistol"},
    @{full_name="Морозов Антон Ігорович"; tab_num="008"; unit="3-й батальйон"; weapon_type="rifle"},
    @{full_name="Литвин Вадим Анатолійович"; tab_num="009"; unit="3-й батальйон"; weapon_type="rifle"},
    @{full_name="Ковальчук Леонід Миколайович"; tab_num="010"; unit="1-й батальйон"; weapon_type="rifle"},
    @{full_name="Гальчак Ярослав Вікторович"; tab_num="011"; unit="1-й батальйон"; weapon_type="pistol"},
    @{full_name="Павлюк Юрій Константинович"; tab_num="012"; unit="2-й батальйон"; weapon_type="rifle"},
    @{full_name="Солдатов Сергій Іванович"; tab_num="013"; unit="2-й батальйон"; weapon_type="rifle"},
    @{full_name="Орлов Михайло Аркадійович"; tab_num="014"; unit="3-й батальйон"; weapon_type="sniper"},
    @{full_name="Волков Володимир Юхимович"; tab_num="015"; unit="3-й батальйон"; weapon_type="rifle"}
)

Write-Host "📝 Додавання 15 солдатів..." -ForegroundColor Cyan

foreach ($soldier in $soldiers) {
    $body = $soldier | ConvertTo-Json
    try {
        $response = Invoke-WebRequest -Uri "http://localhost:8000/api/soldiers" -Method POST -ContentType "application/json" -Body $body -Headers $headers -UseBasicParsing
        Write-Host "✓ Додано: $($soldier.full_name)" -ForegroundColor Green
    } catch {
        Write-Host "✗ Помилка: $($soldier.full_name) - $($_.Exception.Message)" -ForegroundColor Red
    }
}

Write-Host "`n✅ Завершено!" -ForegroundColor Green
