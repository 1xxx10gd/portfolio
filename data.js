const projects = [
  {
    "id": "OneDayAtScaryHome",
    "title": "1 Day at Scary Home",
    "genre": "Выживание в зимнем доме",
    "hero": "assets/OneDayAtScaryHome/02_WinterExterior.jpg",
    "desc": "Сценарии раунда, поведение существа и взаимодействие с домом.",
    "tags": [
      "Маршрутизация NPC",
      "События сервера",
      "Радио и субтитры"
    ],
    "images": [
      {
        "src": "assets/OneDayAtScaryHome/01_Arrival.jpg",
        "caption": "Вступительная сцена приезда грузовика",
        "kind": "game"
      },
      {
        "src": "assets/OneDayAtScaryHome/02_WinterExterior.jpg",
        "caption": "Персонаж после прибытия и сценарная цель входа в дом",
        "kind": "game"
      },
      {
        "src": "assets/OneDayAtScaryHome/03_HouseApproach.jpg",
        "caption": "Подход к входной двери перед сценой первого входа",
        "kind": "game"
      },
      {
        "src": "assets/OneDayAtScaryHome/04_EntryHall.jpg",
        "caption": "Дом после первого входа. Цель переключилась на радио",
        "kind": "game"
      },
      {
        "src": "assets/OneDayAtScaryHome/05_RadioBroadcast.jpg",
        "caption": "Активный индикатор радио и реплика диктора",
        "kind": "game"
      }
    ],
    "codes": [
      {
        "name": "MonsterController.luau",
        "path": "ServerScriptService.MonsterController · Script",
        "description": "Состояния NPC, поворот и движение при входе через окно",
        "code": "local function state(actor, name, pose)\n\ttrace(actor, \"state\", name)\n\tstop(actor)\n\tactor.nextPursuitPlan, actor.pursuitFailure = nil, nil\n\tactor.state = name\n\tactor.motionPose = nil\n\tactor.model:SetAttribute(\"MonsterState\", name)\n\tactor.chasing.Value = name == \"Chasing\"\n\tif name ~= \"Chasing\" then\n\t\tactor.model:SetAttribute(\"ChaseTargetUserId\", nil)\n\tend\n\tif pose then\n\t\tclip(actor, pose, 1, clips[pose].Loop, true)\n\tend\nend\n\nlocal function groundRoot(actor, point)\n\treturn point + Vector3.new(0, actor.footHeight, 0)\nend\n\nlocal function pivotRoot(actor, target)\n\tactor.model:PivotTo(target * actor.root.PivotOffset)\nend\n\nlocal function face(actor, point)\n\tlocal direction = flat(point - actor.root.Position)\n\tif direction.Magnitude > .01 then\n\t\tpivotRoot(actor, CFrame.lookAt(actor.root.Position, actor.root.Position + direction))\n\tend\nend\n\nlocal function hold(actor, anchored)\n\tactor.root.Anchored = anchored\n\tactor.humanoid.AutoRotate = not anchored\n\tif anchored then\n\t\tactor.root.AssemblyLinearVelocity = Vector3.zero\n\t\tactor.root.AssemblyAngularVelocity = Vector3.zero\n\telseif actor.root:CanSetNetworkOwnership() then\n\t\tactor.root:SetNetworkOwner(nil)\n\tend\nend\n\nlocal function rootSample(data, t)\n\tlocal samples = data.RootSamples\n\tlocal lo, hi = 1, #samples\n\twhile lo + 1 < hi do\n\t\tlocal mid = math.floor((lo + hi) / 2)\n\t\tif samples[mid][1] <= t then\n\t\t\tlo = mid\n\t\telse\n\t\t\thi = mid\n\t\tend\n\tend\n\tlocal a, b = samples[lo], samples[hi]\n\tlocal alpha = if b[1] > a[1] then math.clamp((t - a[1]) / (b[1] - a[1]), 0, 1) else 0\n\treturn Vector3.new(a[2], a[3], a[4]):Lerp(Vector3.new(b[2], b[3], b[4]), alpha)\nend\n\nlocal function settleCurve(elapsed, first, last)\n\tlocal alpha = math.clamp((elapsed - first) / (last - first), 0, 1)\n\treturn alpha * alpha * (3 - 2 * alpha)\nend\n\nlocal function fittedWindowMotion(actor, name, basis, from, to, settleFrom, settleBy, forwardBy)\n\tlocal data = clips[name]\n\tlocal initial = rootSample(data, 0)\n\tlocal authoredEnd = basis:VectorToWorldSpace(rootSample(data, data.Duration) - initial)\n\tlocal correction = to - from - authoredEnd\n\treturn function(elapsed)\n\t\tlocal travel = basis:VectorToWorldSpace(rootSample(data, elapsed) - initial)\n\t\tlocal rise = settleCurve(elapsed, settleFrom, settleBy)\n\t\tlocal advance = if forwardBy then settleCurve(elapsed, settleFrom, forwardBy) else rise\n\t\tlocal fit = flat(correction) * advance + Vector3.yAxis * (correction.Y * rise)\n\t\tpivotRoot(actor, CFrame.new(from + travel + fit) * basis.Rotation)\n\tend\nend\n"
      },
      {
        "name": "EmergencyRadio.luau",
        "path": "ServerScriptService.EmergencyRadio · Script",
        "description": "Воспроизведение радио, проверка доступности и пропуск записи",
        "code": "local function finishIntro()\n\tif introResolved then\n\t\treturn\n\tend\n\tintroResolved = true\n\ttask.delay(.36, function()\n\t\tif not ReplicatedStorage:GetAttribute(\"RoundFinished\") then\n\t\t\tintroFinished:Fire()\n\t\tend\n\tend)\nend\n\nlocal function finished()\n\treturn ReplicatedStorage:GetAttribute(\"RoundFinished\") == true\nend\n\nlocal function available()\n\treturn radio:GetAttribute(\"EmergencyBroadcastAvailable\") == true\nend\n\nlocal function syncClick()\n\tlocal canStart = available() and not manualUsed and not weatherWaiting\n\t\tand not ReplicatedStorage:GetAttribute(\"RadioMonsterActive\")\n\tradio:SetAttribute(\"EmergencyClickable\", not finished() and (running == true or canStart))\nend\n\nlocal function play(name)\n\tlocal entry = tracks[name]\n\tlocal sound = entry.sound\n\tlocal test = if RunService:IsStudio() then script:GetAttribute(\"V101TestAudioId\") else nil\n\tsound.SoundId = if type(test) == \"string\" and test ~= \"\" then test else entry.template.SoundId\n\tif sound.SoundId == \"\" or finished() then\n\t\treturn false\n\tend\n\tlocal loadedBy = os.clock() + config.BroadcastLoadTimeout\n\twhile not sound.IsLoaded and not finished() and os.clock() < loadedBy do\n\t\ttask.wait(.12)\n\tend\n\tif not sound.IsLoaded or finished() then\n\t\treturn false\n\tend\n\n\tlocal ended = false\n\tlocal connection = sound.Ended:Connect(function()\n\t\tended = true\n\tend)\n\tsound.TimePosition = 0\n\tlocal duration = sound.TimeLength / math.max(sound.PlaybackSpeed, .01)\n\tif name == \"BlizzardRadio\" then\n\t\tReplicatedStorage:SetAttribute(\"V101StormStartAfter\", workspace:GetServerTimeNow() + duration + config.BlizzardAfterRadio)\n\tend\n\tactiveSound, startedAt = sound, os.clock()\n\tsound:Play()\n\tradio:SetAttribute(\"EmergencyTrack\", name)\n\tlocal deadline = os.clock() + duration + 2\n\twhile not ended and sound.IsPlaying and not finished() and os.clock() < deadline do\n\t\ttask.wait(.12)\n\tend\n\tconnection:Disconnect()\n\tactiveSound, startedAt = nil, nil\n\tsound:Stop()\n\tradio:SetAttribute(\"EmergencyTrack\", nil)\n\treturn true\nend\n\nlocal function busy(value)\n\trunning = value\n\tradio:SetAttribute(\"EmergencyBusy\", value == true)\n\tsyncClick()\nend\n\nlocal function manual(player)\n\tif finished() or ReplicatedStorage:GetAttribute(\"RadioMonsterActive\") then\n\t\treturn false\n\tend\n\tlocal character = player and player.Character\n\tlocal humanoid = character and character:FindFirstChildOfClass(\"Humanoid\")\n\tlocal part = character and character:FindFirstChild(\"HumanoidRootPart\")\n\tif not (part and humanoid and humanoid.Health > 0 and not player:GetAttribute(\"RoundEliminated\")\n\t\tand (part.Position - radio.Position).Magnitude <= 10) then\n\t\treturn false\n\tend\n\tlocal from = (character:FindFirstChild(\"Head\") or part).Position\n\tlocal sight = RaycastParams.new()\n\tsight.FilterDescendantsInstances = {character, radio, workspace:FindFirstChild(\"Radio\")}\n\tsight.RespectCanCollide = true\n\tif workspace:Raycast(from, radio.Position - from, sight) then\n\t\treturn false\n\tend\n\tif running then\n\t\tif activeSound and startedAt and os.clock() - startedAt >= .35 then\n\t\t\tradio:SetAttribute(activeSound.Name .. \"Skipped\", true)\n\t\t\tactiveSound:Stop()\n\t\t\tradio:SetAttribute(\"EmergencyTrack\", nil)\n\t\t\treturn true\n\t\tend\n\t\treturn false\n\tend\n\tif manualUsed or weatherWaiting or not available() then\n\t\treturn false\n\tend\n\tmanualUsed = true\n\tbusy(true)\n\ttask.spawn(function()\n\t\tplay(\"IntroBroadcast\")\n\t\tbusy(false)\n\t\tfinishIntro()\n\tend)\n\treturn true\nend\n"
      },
      {
        "name": "EmergencyRadioSubtitles.luau",
        "path": "StarterPlayer.StarterPlayerScripts.EmergencyRadioSubtitles · LocalScript",
        "description": "Поиск реплики по времени, подсветка текста и плавное появление",
        "code": "local function findCue(list, position)\n\tlocal lo, hi = 1, #list\n\twhile lo <= hi do\n\t\tlocal mid = math.floor((lo + hi) * .5)\n\t\tlocal cue = list[mid]\n\t\tif position < cue[1] then\n\t\t\thi = mid - 1\n\t\telseif position >= cue[2] then\n\t\t\tlo = mid + 1\n\t\telse\n\t\t\treturn cue\n\t\tend\n\tend\nend\n\nlocal previousMarkup\nlocal opacity = 0\n\nlocal function escape(value)\n\treturn (value:gsub(\"&\", \"&amp;\"):gsub(\"<\", \"&lt;\"):gsub(\">\", \"&gt;\"))\nend\n\nlocal function markup(segments, t)\n\tlocal lines = {}\n\tfor i, part in segments do\n\t\tlocal first, last = part[1], part[2]\n\t\tlocal inactive = if t < first then Color3.fromRGB(154, 165, 176) else Color3.fromRGB(185, 192, 201)\n\t\tlocal focus = math.clamp(math.min((t - first) / .19, (last - t) / .18), 0, 1)\n\t\tlocal hex = inactive:Lerp(Color3.new(1, 1, 1), focus):ToHex()\n\t\tlines[i] = string.format('<font color=\"#%s\">%s</font>', hex, escape(part[3]))\n\tend\n\treturn table.concat(lines, \"<br />\")\nend\nlocal elapsed = 0\n\nlocal function show(alpha)\n\topacity = alpha\n\tlabel.TextTransparency = 1 - alpha\n\tlabel.TextStrokeTransparency = 1 - .78 * alpha\n\tsource.TextTransparency = 1 - .86 * alpha\n\tsource.TextStrokeTransparency = 1 - .65 * alpha\n\tlabel.Visible, source.Visible = alpha > 0, alpha > 0\nend\nlocal connection\nconnection = RunService.Heartbeat:Connect(function(dt)\n\telapsed += dt\n\tif elapsed < .038 then\n\t\treturn\n\tend\n\tlocal step = elapsed\n\telapsed = 0\n\tif RS:GetAttribute(\"RoundFinished\") then\n\t\tgui:Destroy()\n\t\tconnection:Disconnect()\n\t\treturn\n\tend\n\tlocal character = player.Character\n\tlocal root = character and character:FindFirstChild(\"HumanoidRootPart\")\n\tlocal h = character and character:FindFirstChildOfClass(\"Humanoid\")\n\tlocal track = radio:GetAttribute(\"EmergencyTrack\")\n\tlocal sound = track and radio:FindFirstChild(track)\n\tlocal list = track and cues[track]\n\tlocal cue, t\n\tif sound and list and sound.IsLoaded and sound.IsPlaying and root and h and h.Health > 0\n\t\tand not player:GetAttribute(\"RoundEliminated\") and not character:GetAttribute(\"V9Cinematic\")\n\t\tand (root.Position - radio.Position).Magnitude < 37 then\n\t\tt = sound.TimePosition\n\t\tcue = findCue(list, t)\n\tend\n\tif not cue then\n\t\tif not h or h.Health <= 0 or player:GetAttribute(\"RoundEliminated\") then\n\t\t\tshow(0)\n\t\telse\n\t\t\tshow(math.max(0, opacity - step / .35))\n\t\tend\n\t\treturn\n\tend\n\tlocal currentMarkup = markup(cue[3], t)\n\tif currentMarkup ~= previousMarkup then\n\t\tlabel.Text = currentMarkup\n\t\tpreviousMarkup = currentMarkup\n\tend\n\tshow(math.clamp(math.min((t - cue[1]) / .25, (cue[2] - t) / .35), 0, 1))\nend)\n"
      },
      {
        "name": "DoorCutsceneClient.luau",
        "path": "StarterPlayer.StarterPlayerScripts.DoorCutsceneClient · LocalScript",
        "description": "Управление интерфейсом и положением руки в кат-сцене",
        "code": "local function toggleBars(show)\n\tlocal twInfo = TweenInfo.new(0.6, Enum.EasingStyle.Cubic, Enum.EasingDirection.Out)\n\tTweenService:Create(topBar, twInfo, { Position = show and UDim2.new(0, 0, 0, 0) or UDim2.new(0, 0, -0.15, 0) }):Play()\n\tTweenService:Create(bottomBar, twInfo, { Position = show and UDim2.new(0, 0, 0.92, 0) or UDim2.new(0, 0, 1.05, 0) }):Play()\nend\n\nlocal hiddenGuis = {}\n\nlocal function hideAllGuis()\n\ttable.clear(hiddenGuis)\n\tfor _, gui in ipairs(playerGui:GetChildren()) do\n\t\tif gui:IsA(\"ScreenGui\") and gui ~= cinemaGui and gui.Enabled then\n\t\t\thiddenGuis[gui] = true\n\t\t\tgui.Enabled = false\n\t\tend\n\tend\n\tpcall(function()\n\t\tStarterGui:SetCoreGuiEnabled(Enum.CoreGuiType.All, false)\n\tend)\nend\n\nlocal function restoreAllGuis()\n\tfor gui, _ in pairs(hiddenGuis) do\n\t\tif gui and gui.Parent then\n\t\t\tgui.Enabled = true\n\t\tend\n\tend\n\ttable.clear(hiddenGuis)\n\tpcall(function()\n\t\tStarterGui:SetCoreGuiEnabled(Enum.CoreGuiType.All, true)\n\tend)\nend\n\nlocal function smooth(t)\n\treturn t * t * (3 - 2 * t)\nend\n\nlocal function solveShoulderToHandle(torso, handlePos, rightShoulder, tug)\n\ttug = tug or 0\n\tlocal shoulderWorldPos = torso.CFrame:PointToWorldSpace(Vector3.new(1.0, 0.5, 0))\n\tlocal toHandle = handlePos - shoulderWorldPos\n\tlocal dir = if toHandle.Magnitude > .01 then toHandle.Unit else torso.CFrame.LookVector\n\tlocal armCenter = handlePos - (dir * 1.0)\n\tlocal upVector = -dir\n\tlocal refForward = torso.CFrame.LookVector\n\tlocal rightVector = upVector:Cross(refForward)\n\tif rightVector.Magnitude < .001 then\n\t\trightVector = torso.CFrame.RightVector\n\tend\n\trightVector = rightVector.Unit\n\tlocal forwardVector = rightVector:Cross(upVector).Unit\n\n\tlocal armRotation = CFrame.fromMatrix(armCenter, rightVector, upVector, forwardVector)\n\tif tug ~= 0 then\n\t\tarmRotation = armRotation * CFrame.Angles(0, math.rad(tug), 0)\n\tend\n\treturn torso.CFrame:Inverse() * armRotation * rightShoulder.C1\nend\n\nlocal function upright(vector, fallback)\n\tlocal flat = vector * Vector3.new(1, 0, 1)\n\treturn if flat.Magnitude > .01 then flat.Unit else fallback\nend\n"
      }
    ]
  },
  {
    "id": "LowerRooms",
    "title": "Нижние комнаты",
    "genre": "Подземные помещения",
    "hero": "assets/LowerRooms/05_GeneratedRoom.jpg",
    "desc": "Генерация комнат, взаимодействие с дверями и предметами, укрытия.",
    "tags": [
      "Генерация комнат",
      "Инвентарь",
      "Укрытия"
    ],
    "images": [
      {
        "src": "assets/LowerRooms/01_Lobby.jpg",
        "caption": "Стартовое помещение и первая запертая дверь",
        "kind": "game"
      },
      {
        "src": "assets/LowerRooms/02_EquippedKey.jpg",
        "caption": "Ключ в руке и слот инвентаря",
        "kind": "game"
      },
      {
        "src": "assets/LowerRooms/03_BarricadedDoor.jpg",
        "caption": "Подготовка к снятию лент перед использованием ключа",
        "kind": "game"
      },
      {
        "src": "assets/LowerRooms/04_Passage.jpg",
        "caption": "Открытый проход в первую комнату после лент и ключа",
        "kind": "game"
      },
      {
        "src": "assets/LowerRooms/05_GeneratedRoom.jpg",
        "caption": "Интерьер первой подключённой комнаты и подсвеченное укрытие",
        "kind": "game"
      },
      {
        "src": "assets/LowerRooms/06_Locker.jpg",
        "caption": "Подсветка шкафа перед входом",
        "kind": "game"
      },
      {
        "src": "assets/LowerRooms/07_InsideLocker.jpg",
        "caption": "Вид из шкафа через щель и подсказка выхода",
        "kind": "game"
      },
      {
        "src": "assets/LowerRooms/08_VendingMachine.jpg",
        "caption": "Камера у открытого интерфейса автомата с предметами",
        "kind": "game"
      }
    ],
    "codes": [
      {
        "name": "RoomManager.luau",
        "path": "ServerScriptService.RoomManager · Script",
        "description": "Выбор следующей комнаты без частых повторов",
        "code": "local function pickRandomRoomWithoutRepeat(pool)\n\tif not pool or #pool == 0 then\n\t\treturn nil\n\tend\n\tif #pool == 1 then\n\t\treturn pool[1]\n\tend\n\n\tlocal available = {}\n\tfor _, template in ipairs(pool) do\n\t\tlocal isRecent = false\n\t\tfor _, recent in ipairs(recentTemplates) do\n\t\t\tif recent == template.Name then\n\t\t\t\tisRecent = true\n\t\t\t\tbreak\n\t\t\tend\n\t\tend\n\t\tif not isRecent then\n\t\t\ttable.insert(available, template)\n\t\tend\n\tend\n\n\tif #available == 0 then\n\t\tavailable = pool\n\t\trecentTemplates = {}\n\tend\n\n\tlocal chosen = available[math.random(1, #available)]\n\ttable.insert(recentTemplates, chosen.Name)\n\tif #recentTemplates > math.clamp(#pool - 1, 1, 3) then\n\t\ttable.remove(recentTemplates, 1)\n\tend\n\n\treturn chosen\nend\n"
      },
      {
        "name": "GlobalLockerService.luau",
        "path": "ServerScriptService.GlobalLockerService · Script",
        "description": "Вход в шкаф, блокировка движения и таймер укрытия",
        "code": "local function EnterLocker(lockerData, character)\n\tif not character or not character:FindFirstChild(\"HumanoidRootPart\") then\n\t\treturn\n\tend\n\tif character:FindFirstChild(\"CantHide\") or character:GetAttribute(\"CantHideAnywhere\") == true then\n\t\treturn\n\tend\n\n\tlocal hrp = character.HumanoidRootPart\n\tlocal hum = character:FindFirstChildOfClass(\"Humanoid\")\n\tlocal closetPoint = lockerData.ClosetPoint\n\tlocal prompt = lockerData.Prompt\n\tlocal player = Players:GetPlayerFromCharacter(character)\n\n\tif hum then\n\t\thum:UnequipTools()\n\tend\n\n\tTagSYS(character, \"Hidden\", false)\n\tTagSYS(character, \"CameraLocked\", false)\n\n\tlockerData.IsOccupied = true\n\tlockerData.CanInteract = false\n\tlockerData.PersonHiding = character\n\tif player then\n\t\tplayerInLocker[player] = lockerData\n\tend\n\n\tif prompt then\n\t\tprompt.Enabled = false\n\tend\n\n\tAnimateDoor(lockerData, \"Open\")\n\ttask.wait(0.38)\n\n\tif hum then\n\t\thum.WalkSpeed = 0\n\t\thum.JumpPower = 0\n\t\thum.JumpHeight = 0\n\t\thum.AutoRotate = false\n\tend\n\n\thrp.CFrame = closetPoint.CFrame\n\thrp.Anchored = true\n\n\ttask.delay(0.5, function()\n\t\tif lockerData.IsOccupied and lockerData.PersonHiding == character then\n\t\t\tlockerData.CanInteract = true\n\t\tend\n\tend)\n\n\ttask.wait(0.08)\n\tAnimateDoor(lockerData, \"Close\")\n\n\tstopHideTimer(lockerData)\n\tlockerData.HideThread = task.spawn(function()\n\t\ttask.wait(HIDE_SAFE_TIME)\n\n\t\tif lockerData.IsOccupied and lockerData.PersonHiding == character then\n\t\t\tif player then\n\t\t\t\tpanicRemote:FireClient(player, true)\n\t\t\tend\n\n\t\t\ttask.wait(HIDE_ESCAPE_WINDOW)\n\n\t\t\tif lockerData.IsOccupied and lockerData.PersonHiding == character then\n\t\t\t\tejectPlayerByHide(lockerData, character)\n\t\t\tend\n\t\tend\n\tend)\n\n\ttask.wait(0.55)\n\tFadeVignette(character, true)\nend\n"
      },
      {
        "name": "HideController.luau",
        "path": "StarterPlayer.StarterPlayerScripts.HideController · LocalScript",
        "description": "Фиксация камеры и выход из укрытия по движению",
        "code": "local function lockCamera(enable)\n\tif enable then\n\t\tisCameraLocked = true\n\t\tcamera.CameraType = Enum.CameraType.Scriptable\n\n\t\tif cameraConnection then\n\t\t\tcameraConnection:Disconnect()\n\t\tend\n\t\tcameraConnection = RunService.RenderStepped:Connect(function()\n\t\t\tlocal char = player.Character\n\t\t\tif char and char:FindFirstChild(\"HumanoidRootPart\") and char:FindFirstChild(\"Head\") and char:FindFirstChild(\"Humanoid\") then\n\t\t\t\tlocal headPos = char.Head.Position\n\t\t\t\tlocal hrpCF = char.HumanoidRootPart.CFrame\n\t\t\t\tlocal hum = char.Humanoid\n\n\t\t\t\tlocal currentLookOffset = hum.CameraOffset.Z\n\t\t\t\tlocal cameraLookOffsetVector = hrpCF.LookVector * (-currentLookOffset)\n\t\t\t\tlocal finalCameraPosition = headPos + cameraLookOffsetVector\n\n\t\t\t\tcamera.CFrame = CFrame.new(finalCameraPosition, finalCameraPosition + hrpCF.LookVector)\n\t\t\tend\n\t\tend)\n\telse\n\t\tisCameraLocked = false\n\t\tif cameraConnection then\n\t\t\tcameraConnection:Disconnect()\n\t\t\tcameraConnection = nil\n\t\tend\n\t\tcamera.CameraType = Enum.CameraType.Custom\n\tend\nend\n\nlocal function triggerExit()\n\tif (isHidden or isCameraLocked) and not exitDebounce then\n\t\texitDebounce = true\n\t\texitRemote:FireServer()\n\tend\nend\n\nUserInputService.InputBegan:Connect(function(input, gameProcessed)\n\tif input.KeyCode == Enum.KeyCode.W or input.KeyCode == Enum.KeyCode.Up then\n\t\ttriggerExit()\n\tend\nend)\n\nlocal function cancelHintTimer()\n\tif hintDelayThread then\n\t\ttask.cancel(hintDelayThread)\n\t\thintDelayThread = nil\n\tend\nend\n\nlocal function startMovementWatcher(char)\n\tif moveConnection then\n\t\tmoveConnection:Disconnect()\n\tend\n\tlocal hum = char:WaitForChild(\"Humanoid\")\n\tlocal hrp = char:WaitForChild(\"HumanoidRootPart\")\n\n\tmoveConnection = RunService.Heartbeat:Connect(function()\n\t\tif (isHidden or isCameraLocked) and not exitDebounce then\n\t\t\tif hum.MoveDirection.Magnitude > 0.15 then\n\t\t\t\tlocal forwardDot = hum.MoveDirection:Dot(hrp.CFrame.LookVector)\n\t\t\t\tif forwardDot > 0.35 then\n\t\t\t\t\ttriggerExit()\n\t\t\t\tend\n\t\t\tend\n\t\tend\n\tend)\nend\n"
      },
      {
        "name": "ItemSystemServer.luau",
        "path": "ServerScriptService.ItemSystemServer · Script",
        "description": "Проверка фонарика на сервере и подсчёт предметов",
        "code": "flashlightToggleRemote.OnServerEvent:Connect(function(player, tool, isEnabled)\n\tif not tool or not tool:IsA(\"Tool\") then\n\t\treturn\n\tend\n\tif tool.Parent ~= player.Character then\n\t\treturn\n\tend\n\n\tlocal bulb = tool:FindFirstChild(\"Bulb\", true)\n\tlocal spotLight = bulb and bulb:FindFirstChildWhichIsA(\"SpotLight\")\n\tif spotLight then\n\t\tspotLight.Enabled = isEnabled\n\tend\nend)\n\nlocal function countItem(player, itemName)\n\tlocal count = 0\n\tlocal char = player.Character\n\tlocal bp = player:FindFirstChild(\"Backpack\")\n\n\tif char then\n\t\tfor _, item in ipairs(char:GetChildren()) do\n\t\t\tif item:IsA(\"Tool\") and item.Name:lower() == itemName:lower() then\n\t\t\t\tcount += 1\n\t\t\tend\n\t\tend\n\tend\n\tif bp then\n\t\tfor _, item in ipairs(bp:GetChildren()) do\n\t\t\tif item:IsA(\"Tool\") and item.Name:lower() == itemName:lower() then\n\t\t\t\tcount += 1\n\t\t\tend\n\t\tend\n\tend\n\treturn count\nend\n"
      },
      {
        "name": "DoorsInventory.luau",
        "path": "StarterPlayer.StarterPlayerScripts.DoorsInventory · LocalScript",
        "description": "Типы предметов, стаки и наличие заряда",
        "code": "local function getItemConfig(tool)\n\tif not tool then\n\t\treturn nil\n\tend\n\tlocal nameLower = tool.Name:lower()\n\tlocal customType = tool:GetAttribute(\"ItemType\")\n\n\tif customType == \"Key\" or string.find(nameLower, \"key\") or string.find(nameLower, \"ключ\") then\n\t\treturn { Type = \"Key\", CanStack = false, MaxStack = 1, HasCharge = false }\n\tend\n\n\tif customType == \"Light\"\n\t\tor string.find(nameLower, \"flashlight\")\n\t\tor string.find(nameLower, \"lighter\")\n\t\tor string.find(nameLower, \"фонар\")\n\t\tor string.find(nameLower, \"зажигал\") then\n\t\treturn { Type = \"Light\", CanStack = false, MaxStack = 1, HasCharge = true }\n\tend\n\n\tif customType == \"Fluid\" or string.find(nameLower, \"fluid\") or string.find(nameLower, \"бензин\") then\n\t\treturn { Type = \"Consumable\", CanStack = false, MaxStack = 1, HasCharge = false }\n\tend\n\n\tif customType == \"Bandage\" or string.find(nameLower, \"bandage\") or string.find(nameLower, \"бинт\") then\n\t\treturn { Type = \"Consumable\", CanStack = true, MaxStack = 3, HasCharge = false }\n\tend\n\n\treturn { Type = \"Consumable\", CanStack = true, MaxStack = MAX_STACK, HasCharge = false }\nend\n"
      }
    ]
  },
  {
    "id": "LightInRoom",
    "title": "Свет в комнате",
    "genre": "Психологический хоррор",
    "hero": "assets/LightInRoom/04_RulesFolder.jpg",
    "desc": "Режимы игры, прогресс концовок, интерфейс и патрулирование существа.",
    "tags": [
      "Pathfinding",
      "Сохранение прогресса",
      "Клиентский интерфейс"
    ],
    "images": [
      {
        "src": "assets/LightInRoom/01_Modes.jpg",
        "caption": "Экран выбора трёх режимов и правил их открытия",
        "kind": "game"
      },
      {
        "src": "assets/LightInRoom/02_EndingsArchive.jpg",
        "caption": "Архив с карточкой четвёртой концовки",
        "kind": "game"
      },
      {
        "src": "assets/LightInRoom/03_Workwear.jpg",
        "caption": "Рабочая форма после вступления, первые приборы и цель",
        "kind": "game"
      },
      {
        "src": "assets/LightInRoom/04_RulesFolder.jpg",
        "caption": "Папка в комнате и подсказка взаимодействия",
        "kind": "game"
      },
      {
        "src": "assets/LightInRoom/05_Rules.jpg",
        "caption": "Открытая памятка и переключение цели на выживание",
        "kind": "game"
      }
    ],
    "codes": [
      {
        "name": "BloodDayPatrol.luau",
        "path": "ServerScriptService.BloodDayPatrol · ModuleScript",
        "description": "Проверка препятствий и построение маршрута",
        "code": "function Patrol:ground(position)\n\treturn Vector3.new(position.X, self.floorY + self.footOffset + 0.045, position.Z)\nend\n\nfunction Patrol:withinRoom(position)\n\tlocal localPos = self.floorPart.CFrame:PointToObjectSpace(position)\n\treturn math.abs(localPos.X) <= self.floorPart.Size.X / 2 - 1.8\n\t\tand math.abs(localPos.Z) <= self.floorPart.Size.Z / 2 - 1.8\nend\n\nfunction Patrol:clearSegment(from, to)\n\tlocal delta = horizontal(to - from)\n\tif delta.Magnitude < 0.01 then\n\t\treturn true\n\tend\n\tlocal center = Vector3.new(from.X, self.floorY + 3.56, from.Z)\n\treturn self:withinRoom(to)\n\t\tand not workspace:Blockcast(CFrame.new(center), Vector3.new(3.66, 6.90, 3.66), delta, self.cast)\nend\n\nfunction Patrol:routeTo(destination)\n\tdestination = self:ground(destination)\n\tlocal from = self:ground(self.root.Position)\n\ttable.clear(self.points)\n\tself.goal = nil\n\tif self:clearSegment(from, destination) then\n\t\tself.points[1] = destination\n\telse\n\t\tlocal navStart = Vector3.new(from.X, self.floorY + 0.15, from.Z)\n\t\tlocal navEnd = Vector3.new(destination.X, self.floorY + 0.15, destination.Z)\n\t\tlocal ok = pcall(self.path.ComputeAsync, self.path, navStart, navEnd)\n\t\tif not ok or self.path.Status ~= Enum.PathStatus.Success then\n\t\t\treturn false\n\t\tend\n\t\tlocal previous = from\n\t\tfor i, waypoint in self.path:GetWaypoints() do\n\t\t\tlocal p = self:ground(waypoint.Position)\n\t\t\tif i == 1 and (previous - p).Magnitude < 0.65 then\n\t\t\t\tcontinue\n\t\t\tend\n\t\t\tif not self:clearSegment(previous, p) then\n\t\t\t\ttable.clear(self.points)\n\t\t\t\treturn false\n\t\t\tend\n\t\t\tself.points[#self.points + 1] = p\n\t\t\tprevious = p\n\t\tend\n\t\tif (previous - destination).Magnitude > 0.7 then\n\t\t\tif not self:clearSegment(previous, destination) then\n\t\t\t\ttable.clear(self.points)\n\t\t\t\treturn false\n\t\t\tend\n\t\t\tself.points[#self.points + 1] = destination\n\t\tend\n\tend\n\tself.index = 1\n\tself.goal = self.points[1]\n\treturn self.goal ~= nil\nend\n"
      },
      {
        "name": "HorrorEndingsService.luau",
        "path": "ServerScriptService.HorrorEndingsService · Script",
        "description": "Загрузка, объединение и синхронизация прогресса",
        "code": "local function readMap(value)\n\tlocal out = {}\n\tif type(value) ~= \"table\" then\n\t\treturn out\n\tend\n\tfor id, entry in (type(value.unlocked) == \"table\" and value.unlocked or value) do\n\t\tif Catalog.ById[id] then\n\t\t\tif type(entry) == \"table\" then\n\t\t\t\tout[id] = {count = math.max(1, tonumber(entry.count) or 1), firstAt = tonumber(entry.firstAt) or os.time()}\n\t\t\telseif entry == true then\n\t\t\t\tout[id] = {count = 1, firstAt = os.time()}\n\t\t\tend\n\t\tend\n\tend\n\treturn out\nend\n\nlocal function applyDelta(map, delta)\n\tfor id, entry in delta do\n\t\tlocal prior = map[id]\n\t\tmap[id] = {\n\t\t\tcount = (prior and prior.count or 0) + entry.count, \n\t\t\tfirstAt = prior and math.min(prior.firstAt, entry.firstAt) or entry.firstAt, \n\t\t}\n\tend\nend\n\nlocal function visibleEndings(state)\n\tlocal view = table.clone(state.saved)\n\tif state.flight then\n\t\tapplyDelta(view, state.flight.delta)\n\tend\n\tapplyDelta(view, state.pending)\n\treturn view\nend\n\nlocal function sync(player, state, payload)\n\tif player.Parent ~= Players then\n\t\treturn\n\tend\n\tpayload.unlocked = visibleEndings(state)\n\tlocal blood, nightmare = ModeProgression.unlocks(payload.unlocked)\n\tplayer:SetAttribute(\"RoomBloodMoonUnlocked\", blood)\n\tplayer:SetAttribute(\"RoomNightmareUnlocked\", nightmare)\n\tplayer:SetAttribute(\"RoomProgressLoaded\", not state.loading)\n\tsyncEvent:FireClient(player, payload)\nend\n\nlocal function getState(player)\n\tlocal uid = player.UserId\n\tif states[uid] then\n\t\treturn states[uid]\n\tend\n\tlocal state = {\n\t\tkey = \"plr_\" .. tostring(uid), \n\t\tuid = uid, \n\t\tpending = {}, \n\t\tsaved = {}, \n\t\tawarded = {}, \n\t\tflight = nil, \n\t\tloading = true, \n\t\tsaving = false, \n\t}\n\tstates[uid] = state\n\ttask.spawn(function()\n\t\tif store and uid > 0 then\n\t\t\tlocal ok, value = pcall(store.GetAsync, store, state.key)\n\t\t\tif ok then\n\t\t\t\tstate.saved = readMap(value)\n\t\t\tend\n\t\tend\n\t\tstate.loading = false\n\t\tsync(player, state, {mode = \"Sync\"})\n\tend)\n\treturn state\nend\n"
      },
      {
        "name": "RoomModeProgression.luau",
        "path": "ReplicatedStorage.RoomModeProgression · ModuleScript",
        "description": "Проверка доступности игровых режимов",
        "code": "local Progression = {}\n\nfunction Progression.unlocks(endings)\n\treturn endings.NormalDawn ~= nil, endings.BloodMoonTrue ~= nil or endings.LastSignal ~= nil\nend\n\nfunction Progression.canSelect(player, mode)\n\tif mode == \"Normal\" then\n\t\treturn true\n\tend\n\tif mode == \"BloodMoon\" then\n\t\treturn player:GetAttribute(\"RoomBloodMoonUnlocked\") == true\n\tend\n\tif mode == \"Nightmare\" then\n\t\treturn player:GetAttribute(\"RoomNightmareUnlocked\") == true\n\tend\n\treturn false\nend\n\nreturn Progression\n"
      },
      {
        "name": "MainMenuClient.luau",
        "path": "StarterGui.MainMenuGui.MainMenuClient · LocalScript",
        "description": "Синхронизация концовок и управление окном архива",
        "code": "refreshEndingsArchive()\n\nif endingsSyncEv then\n\tendingsSyncEv.OnClientEvent:Connect(function(payload)\n\t\tif type(payload) == \"table\" and type(payload.unlocked) == \"table\" then\n\t\t\tmergeUnlocked(payload.unlocked)\n\t\t\trefreshEndingsArchive()\n\t\tend\n\tend)\nend\n\nif getEndingsFunc then\n\ttask.spawn(function()\n\t\tlocal ok, data = pcall(function()\n\t\t\treturn getEndingsFunc:InvokeServer()\n\t\tend)\n\t\tif ok and type(data) == \"table\" then\n\t\t\tmergeUnlocked(data)\n\t\t\trefreshEndingsArchive()\n\t\tend\n\tend)\nend\n\nlocal lastEndBtnAt = 0\n\nlocal function openEndingsModal()\n\tif chosen or not menuReady or os.clock() - lastEndBtnAt < 0.15 then\n\t\treturn\n\tend\n\tlastEndBtnAt = os.clock()\n\tplayMenuHoverTick()\n\trefreshEndingsArchive()\n\tcard.Visible = false\n\tendingsModal.Visible = true\nend\nendingsBtn.Activated:Connect(openEndingsModal)\nendingsBtn.MouseButton1Click:Connect(openEndingsModal)\n\nlocal ebBase = endingsBtn.BackgroundColor3\nendingsBtn.MouseEnter:Connect(function()\n\tendingsBtn.BackgroundColor3 = Color3.fromRGB(34, 34, 42)\n\tplayMenuHoverTick()\nend)\nendingsBtn.MouseLeave:Connect(function()\n\tendingsBtn.BackgroundColor3 = ebBase\nend)\n\nlocal lastCloseAt = 0\n\nlocal function closeEndingsModal()\n\tif os.clock() - lastCloseAt < 0.15 then\n\t\treturn\n\tend\n\tlastCloseAt = os.clock()\n\tplayMenuHoverTick()\n\tendingsModal.Visible = false\n\tif not chosen then\n\t\tcard.Visible = true\n\tend\nend\nmCloseBtn.Activated:Connect(closeEndingsModal)\nmCloseBtn.MouseButton1Click:Connect(closeEndingsModal)\n\nlocal cbBase = mCloseBtn.BackgroundColor3\nmCloseBtn.MouseEnter:Connect(function()\n\tmCloseBtn.BackgroundColor3 = Color3.fromRGB(132, 24, 30)\nend)\nmCloseBtn.MouseLeave:Connect(function()\n\tmCloseBtn.BackgroundColor3 = cbBase\nend)\n"
      },
      {
        "name": "RoomScreenLayout.luau",
        "path": "ReplicatedStorage.RoomScreenLayout · ModuleScript",
        "description": "Безопасная область интерфейса и обновление размеров",
        "code": "local GuiService = game:GetService(\"GuiService\")\n\nlocal ScreenLayout = {}\n\nfunction ScreenLayout.useFullScreen(gui: ScreenGui)\n\tgui.ScreenInsets = Enum.ScreenInsets.None\n\tgui.ClipToDeviceSafeArea = false\n\tgui.SafeAreaCompatibility = Enum.SafeAreaCompatibility.None\nend\n\nfunction ScreenLayout.safeContent(parent: GuiBase2d, zIndex: number): Frame\n\tlocal content = Instance.new(\"Frame\")\n\tcontent.Name = \"SafeContent\"\n\tcontent.BackgroundTransparency = 1\n\tcontent.BorderSizePixel = 0\n\tcontent.Active = false\n\tcontent.ZIndex = zIndex\n\tcontent.Parent = parent\n\n\tlocal function update()\n\t\tlocal full = GuiService:GetInsetArea(Enum.ScreenInsets.None)\n\t\tlocal safe = GuiService:GetInsetArea(Enum.ScreenInsets.DeviceSafeInsets)\n\t\tlocal offset = safe.Min - full.Min\n\t\tcontent.Position = UDim2.fromOffset(offset.X, offset.Y)\n\t\tcontent.Size = UDim2.fromOffset(safe.Width, safe.Height)\n\tend\n\n\tlocal connections = {\n\t\tparent:GetPropertyChangedSignal(\"AbsoluteSize\"):Connect(update), \n\t\tparent:GetPropertyChangedSignal(\"AbsolutePosition\"):Connect(update), \n\t\tGuiService:GetPropertyChangedSignal(\"TopbarInset\"):Connect(update), \n\t}\n\tcontent.Destroying:Once(function()\n\t\tfor _, connection in connections do\n\t\t\tconnection:Disconnect()\n\t\tend\n\tend)\n\tupdate()\n\treturn content\nend\n\nreturn ScreenLayout\n"
      }
    ]
  }
];
