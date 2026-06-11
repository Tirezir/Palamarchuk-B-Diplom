#!/usr/bin/env python3
"""Скрипт для додавання тестових даних через API."""

import asyncio
import httpx

BASE_URL = "http://localhost:8000"

SOLDIERS_DATA = [
    {"full_name": "Іванов Іван Іванович", "tab_num": "001", "unit": "1-й батальйон", "weapon_type": "rifle"},
    {"full_name": "Петров Петро Петрович", "tab_num": "002", "unit": "1-й батальйон", "weapon_type": "rifle"},
    {"full_name": "Сидоров Сидір Сидорович", "tab_num": "003", "unit": "1-й батальйон", "weapon_type": "rifle"},
    {"full_name": "Кравченко Роман Миколайович", "tab_num": "004", "unit": "2-й батальйон", "weapon_type": "rifle"},
    {"full_name": "Шевченко Олег Сергійович", "tab_num": "005", "unit": "2-й батальйон", "weapon_type": "rifle"},
    {"full_name": "Коваленко Максим Дмитрович", "tab_num": "006", "unit": "2-й батальйон", "weapon_type": "rifle"},
    {"full_name": "Нікітін Денис Олегович", "tab_num": "007", "unit": "3-й батальйон", "weapon_type": "pistol"},
    {"full_name": "Морозов Антон Ігорович", "tab_num": "008", "unit": "3-й батальйон", "weapon_type": "rifle"},
    {"full_name": "Литвин Вадим Анатолійович", "tab_num": "009", "unit": "3-й батальйон", "weapon_type": "rifle"},
    {"full_name": "Ковальчук Леонід Миколайович", "tab_num": "010", "unit": "1-й батальйон", "weapon_type": "rifle"},
    {"full_name": "Гальчак Ярослав Вікторович", "tab_num": "011", "unit": "1-й батальйон", "weapon_type": "pistol"},
    {"full_name": "Павлюк Юрій Константинович", "tab_num": "012", "unit": "2-й батальйон", "weapon_type": "rifle"},
    {"full_name": "Солдатов Сергій Іванович", "tab_num": "013", "unit": "2-й батальйон", "weapon_type": "rifle"},
    {"full_name": "Орлов Михайло Аркадійович", "tab_num": "014", "unit": "3-й батальйон", "weapon_type": "sniper"},
    {"full_name": "Волков Володимир Юхимович", "tab_num": "015", "unit": "3-й батальйон", "weapon_type": "rifle"},
]

EXERCISES_DATA = [
    {
        "code": "ВПС-2",
        "name": "Вправа початкового стрільбища №2 (ФОРТ-17)",
        "exercise_type": "VPS",
        "weapon_type": "pistol",
        "total_shots": 5,
        "max_score": 25,
        "grade_excellent": 24,
        "grade_good": 20,
        "grade_satisfactory": 16,
        "description": "Вправа на дальність 50 м для пістолета ФОРТ-17",
        "distance_m": 50,
        "is_active": True,
    },
    {
        "code": "ВПС-3",
        "name": "Вправа початкового стрільбища №3 (СВД)",
        "exercise_type": "VPS",
        "weapon_type": "sniper",
        "total_shots": 3,
        "max_score": 15,
        "grade_excellent": 14,
        "grade_good": 12,
        "grade_satisfactory": 10,
        "description": "Вправа на дальність 300 м для снайперської гвинтівки СВД",
        "distance_m": 300,
        "is_active": True,
    },
    {
        "code": "ВКС-3",
        "name": "Контрольна вправа №3 (АКМ)",
        "exercise_type": "VKS",
        "weapon_type": "rifle",
        "total_shots": 10,
        "max_score": 50,
        "grade_excellent": 48,
        "grade_good": 40,
        "grade_satisfactory": 32,
        "description": "Контрольна вправа на дальність 200 м для АКМ",
        "distance_m": 200,
        "is_active": True,
    },
    {
        "code": "ВКС-4",
        "name": "Контрольна вправа №4 (ФОРТ-17)",
        "exercise_type": "VKS",
        "weapon_type": "pistol",
        "total_shots": 10,
        "max_score": 40,
        "grade_excellent": 38,
        "grade_good": 32,
        "grade_satisfactory": 26,
        "description": "Контрольна вправа на дальність 25 м для пістолета ФОРТ-17",
        "distance_m": 25,
        "is_active": True,
    },
]

async def add_soldiers():
    """Додати 15 солдатів."""
    async with httpx.AsyncClient() as client:
        # Спочатку отримаємо токен
        login_response = await client.post(
            f"{BASE_URL}/api/auth/login",
            json={"username": "admin", "password": "admin123"}
        )
        token = login_response.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}
        
        for soldier in SOLDIERS_DATA:
            response = await client.post(
                f"{BASE_URL}/api/soldiers",
                json=soldier,
                headers=headers
            )
            if response.status_code == 201:
                print(f"✓ Додано: {soldier['full_name']}")
            else:
                print(f"✗ Помилка: {soldier['full_name']} - {response.text}")

async def add_exercises():
    """Додати вправи."""
    async with httpx.AsyncClient() as client:
        # Отримаємо токен
        login_response = await client.post(
            f"{BASE_URL}/api/auth/login",
            json={"username": "admin", "password": "admin123"}
        )
        token = login_response.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}
        
        for exercise in EXERCISES_DATA:
            response = await client.post(
                f"{BASE_URL}/api/exercises",
                json=exercise,
                headers=headers
            )
            if response.status_code == 201:
                print(f"✓ Додано вправу: {exercise['name']}")
            else:
                print(f"✗ Помилка: {exercise['name']} - {response.text}")

async def main():
    """Головна функція."""
    print("=" * 50)
    print("Додавання тестових даних...")
    print("=" * 50)
    
    print("\n📝 Додавання солдатів...")
    await add_soldiers()
    
    print("\n📋 Додавання вправ...")
    await add_exercises()
    
    print("\n✅ Готово!")

if __name__ == "__main__":
    asyncio.run(main())
