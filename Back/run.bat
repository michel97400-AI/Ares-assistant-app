@echo off
echo ====================================
echo Ares Assistant Backend Launcher
echo ====================================
echo.

REM Vérifier si Python est installé
python --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Python n'est pas installé ou pas dans le PATH
    pause
    exit /b 1
)

echo [✓] Python trouvé

REM Vérifier si les dépendances sont installées
pip show fastapi >nul 2>&1
if errorlevel 1 (
    echo [!] Installation des dépendances...
    pip install -r requirements.txt
    if errorlevel 1 (
        echo ERROR: Impossible d'installer les dépendances
        pause
        exit /b 1
    )
    echo [✓] Dépendances installées
) else (
    echo [✓] Dépendances trouvées
)

echo.
echo [*] Vérification de LM Studio...
timeout /t 2 >nul

echo.
echo [*] Lancement du serveur FastAPI...
echo [*] URL: http://localhost:8000
echo [*] Documentation: http://localhost:8000/docs
echo.
echo Appuie sur Ctrl+C pour arrêter le serveur
echo.

python main.py

pause
