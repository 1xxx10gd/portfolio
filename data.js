const projects = [
  {
    "id": "OneDayAtScaryHome",
    "title": "1 Day at Scary Home",
    "genre": "Хоррор · выживание",
    "hero": "assets/OneDayAtScaryHome/02_WinterExterior.jpg",
    "desc": "В этом проекте я работал над преследованием игрока. Для сцены у окна нужно было совместить движение монстра с анимацией, чтобы после прыжка он оказался в нужной точке внутри дома.",
    "tags": [
      "Поведение NPC",
      "События раунда",
      "Звук и субтитры"
    ],
    "images": [
      {
        "src": "assets/OneDayAtScaryHome/01_Arrival.jpg",
        "caption": "Вступительная сцена",
        "kind": "game"
      },
      {
        "src": "assets/OneDayAtScaryHome/02_WinterExterior.jpg",
        "caption": "Зимняя локация",
        "kind": "game"
      },
      {
        "src": "assets/OneDayAtScaryHome/03_HouseApproach.jpg",
        "caption": "Вход в дом",
        "kind": "game"
      },
      {
        "src": "assets/OneDayAtScaryHome/04_EntryHall.jpg",
        "caption": "Интерьер дома",
        "kind": "game"
      },
      {
        "src": "assets/OneDayAtScaryHome/05_RadioBroadcast.jpg",
        "caption": "Радиопередача",
        "kind": "game"
      }
    ],
    "codes": [
      {
        "name": "MonsterController.luau",
        "path": "ServerScriptService.MonsterController · Script",
        "description": "Состояния NPC, поворот и движение при входе через окно",
        "code": "local function state(npc, name, pose)\n\ttrace(npc, \"state\", name)\n\tstop(npc)\n\tnpc.nextPursuitPlan, npc.pursuitFailure = nil, nil\n\tnpc.state = name\n\tnpc.motionPose = nil\n\tnpc.model:SetAttribute(\"MonsterState\", name)\n\tnpc.chasing.Value = name == \"Chasing\"\n\tif name ~= \"Chasing\" then\n\t\tnpc.model:SetAttribute(\"ChaseTargetUserId\", nil)\n\tend\n\tif pose then\n\t\tclip(npc, pose, 1, clips[pose].Loop, true)\n\tend\nend\n\nlocal function groundRoot(npc, pos)\n\treturn pos + Vector3.new(0, npc.footHeight, 0)\nend\n\nlocal function pivotRoot(npc, cf)\n\tnpc.model:PivotTo(cf * npc.root.PivotOffset)\nend\n\nlocal function face(npc, pos)\n\tlocal dir = flat(pos - npc.root.Position)\n\tif dir.Magnitude > .01 then\n\t\tpivotRoot(npc, CFrame.lookAt(npc.root.Position, npc.root.Position + dir))\n\tend\nend\n\nlocal function hold(npc, anc)\n\tnpc.root.Anchored = anc\n\tnpc.humanoid.AutoRotate = not anc\n\tif anc then\n\t\tnpc.root.AssemblyLinearVelocity = Vector3.zero\n\t\tnpc.root.AssemblyAngularVelocity = Vector3.zero\n\telseif npc.root:CanSetNetworkOwnership() then\n\t\tnpc.root:SetNetworkOwner(nil)\n\tend\nend\n\nlocal function rootSample(data, t)\n\tlocal smp = data.RootSamples\n\tlocal lo, hi = 1, #smp\n\twhile lo + 1 < hi do\n\t\tlocal mid = math.floor((lo + hi) / 2)\n\t\tif smp[mid][1] <= t then\n\t\t\tlo = mid\n\t\telse\n\t\t\thi = mid\n\t\tend\n\tend\n\tlocal a, b = smp[lo], smp[hi]\n\tlocal alpha = if b[1] > a[1] then math.clamp((t - a[1]) / (b[1] - a[1]), 0, 1) else 0\n\treturn Vector3.new(a[2], a[3], a[4]):Lerp(Vector3.new(b[2], b[3], b[4]), alpha)\nend\n\nlocal function settleCurve(dt, first, last)\n\tlocal alpha = math.clamp((dt - first) / (last - first), 0, 1)\n\treturn alpha * alpha * (3 - 2 * alpha)\nend\n\nlocal function fittedWindowMotion(npc, name, basis, from, to, tStart, tEnd, fEnd)\n\tlocal data = clips[name]\n\tlocal init = rootSample(data, 0)\n\tlocal endPos = basis:VectorToWorldSpace(rootSample(data, data.Duration) - init)\n\tlocal corr = to - from - endPos\n\treturn function(dt)\n\t\tlocal move = basis:VectorToWorldSpace(rootSample(data, dt) - init)\n\t\tlocal rise = settleCurve(dt, tStart, tEnd)\n\t\tlocal adv = if fEnd then settleCurve(dt, tStart, fEnd) else rise\n\t\tlocal fit = flat(corr) * adv + Vector3.yAxis * (corr.Y * rise)\n\t\tpivotRoot(npc, CFrame.new(from + move + fit) * basis.Rotation)\n\tend\nend\n"
      },
      {
        "name": "EmergencyRadio.luau",
        "path": "ServerScriptService.EmergencyRadio · Script",
        "description": "Воспроизведение радио, проверка доступности и пропуск записи",
        "code": "local function finishIntro()\n\tif introResolved then\n\t\treturn\n\tend\n\tintroResolved = true\n\ttask.delay(.36, function()\n\t\tif not ReplicatedStorage:GetAttribute(\"RoundFinished\") then\n\t\t\tintroFinished:Fire()\n\t\tend\n\tend)\nend\n\nlocal function finished()\n\treturn ReplicatedStorage:GetAttribute(\"RoundFinished\") == true\nend\n\nlocal function available()\n\treturn radio:GetAttribute(\"EmergencyBroadcastAvailable\") == true\nend\n\nlocal function syncClick()\n\tlocal can = available() and not manualUsed and not weatherWaiting\n\t\tand not ReplicatedStorage:GetAttribute(\"RadioMonsterActive\")\n\tradio:SetAttribute(\"EmergencyClickable\", not finished() and (running == true or can))\nend\n\nlocal function play(name)\n\tlocal tr = tracks[name]\n\tlocal s = tr.sound\n\tlocal test = if RunService:IsStudio() then script:GetAttribute(\"V101TestAudioId\") else nil\n\ts.SoundId = if type(test) == \"string\" and test ~= \"\" then test else tr.template.SoundId\n\tif s.SoundId == \"\" or finished() then\n\t\treturn false\n\tend\n\tlocal loadBy = os.clock() + config.BroadcastLoadTimeout\n\twhile not s.IsLoaded and not finished() and os.clock() < loadBy do\n\t\ttask.wait(.12)\n\tend\n\tif not s.IsLoaded or finished() then\n\t\treturn false\n\tend\n\tlocal done = false\n\tlocal con = s.Ended:Connect(function()\n\t\tdone = true\n\tend)\n\ts.TimePosition = 0\n\tlocal dur = s.TimeLength / math.max(s.PlaybackSpeed, .01)\n\tif name == \"BlizzardRadio\" then\n\t\tReplicatedStorage:SetAttribute(\"V101StormStartAfter\", workspace:GetServerTimeNow() + dur + config.BlizzardAfterRadio)\n\tend\n\tactiveSound, startedAt = s, os.clock()\n\ts:Play()\n\tradio:SetAttribute(\"EmergencyTrack\", name)\n\tlocal endTime = os.clock() + dur + 2\n\twhile not done and s.IsPlaying and not finished() and os.clock() < endTime do\n\t\ttask.wait(.12)\n\tend\n\tcon:Disconnect()\n\tactiveSound, startedAt = nil, nil\n\ts:Stop()\n\tradio:SetAttribute(\"EmergencyTrack\", nil)\n\treturn true\nend\n\nlocal function busy(value)\n\trunning = value\n\tradio:SetAttribute(\"EmergencyBusy\", value == true)\n\tsyncClick()\nend\n\nlocal function manual(pl)\n\tif finished() or ReplicatedStorage:GetAttribute(\"RadioMonsterActive\") then\n\t\treturn false\n\tend\n\tlocal char = pl and pl.Character\n\tlocal hum = char and char:FindFirstChildOfClass(\"Humanoid\")\n\tlocal hrp = char and char:FindFirstChild(\"HumanoidRootPart\")\n\tif not (hrp and hum and hum.Health > 0 and not pl:GetAttribute(\"RoundEliminated\")\n\t\tand (hrp.Position - radio.Position).Magnitude <= 10) then\n\t\treturn false\n\tend\n\tlocal from = (char:FindFirstChild(\"Head\") or hrp).Position\n\tlocal rp = RaycastParams.new()\n\trp.FilterDescendantsInstances = {char, radio, workspace:FindFirstChild(\"Radio\")}\n\trp.RespectCanCollide = true\n\tif workspace:Raycast(from, radio.Position - from, rp) then\n\t\treturn false\n\tend\n\tif running then\n\t\tif activeSound and startedAt and os.clock() - startedAt >= .35 then\n\t\t\tradio:SetAttribute(activeSound.Name .. \"Skipped\", true)\n\t\t\tactiveSound:Stop()\n\t\t\tradio:SetAttribute(\"EmergencyTrack\", nil)\n\t\t\treturn true\n\t\tend\n\t\treturn false\n\tend\n\tif manualUsed or weatherWaiting or not available() then\n\t\treturn false\n\tend\n\tmanualUsed = true\n\tbusy(true)\n\ttask.spawn(function()\n\t\tplay(\"IntroBroadcast\")\n\t\tbusy(false)\n\t\tfinishIntro()\n\tend)\n\treturn true\nend\n"
      },
      {
        "name": "EmergencyRadioSubtitles.luau",
        "path": "StarterPlayer.StarterPlayerScripts.EmergencyRadioSubtitles · LocalScript",
        "description": "Поиск реплики по времени, подсветка текста и плавное появление",
        "code": "local function findCue(list, pos)\n\tlocal lo, hi = 1, #list\n\twhile lo <= hi do\n\t\tlocal mid = math.floor((lo + hi) * .5)\n\t\tlocal cue = list[mid]\n\t\tif pos < cue[1] then\n\t\t\thi = mid - 1\n\t\telseif pos >= cue[2] then\n\t\t\tlo = mid + 1\n\t\telse\n\t\t\treturn cue\n\t\tend\n\tend\nend\n\nlocal previousMarkup\nlocal opacity = 0\n\nlocal function escape(value)\n\treturn (value:gsub(\"&\", \"&amp;\"):gsub(\"<\", \"&lt;\"):gsub(\">\", \"&gt;\"))\nend\n\nlocal function markup(parts, t)\n\tlocal lines = {}\n\tfor i, part in parts do\n\t\tlocal first, last = part[1], part[2]\n\t\tlocal base = if t < first then Color3.fromRGB(154, 165, 176) else Color3.fromRGB(185, 192, 201)\n\t\tlocal k = math.clamp(math.min((t - first) / .19, (last - t) / .18), 0, 1)\n\t\tlocal hex = base:Lerp(Color3.new(1, 1, 1), k):ToHex()\n\t\tlines[i] = string.format('<font color=\"#%s\">%s</font>', hex, escape(part[3]))\n\tend\n\treturn table.concat(lines, \"<br />\")\nend\nlocal elapsed = 0\n\nlocal function show(alpha)\n\topacity = alpha\n\tlabel.TextTransparency = 1 - alpha\n\tlabel.TextStrokeTransparency = 1 - .78 * alpha\n\tsource.TextTransparency = 1 - .86 * alpha\n\tsource.TextStrokeTransparency = 1 - .65 * alpha\n\tlabel.Visible, source.Visible = alpha > 0, alpha > 0\nend\nlocal connection\nconnection = RunService.Heartbeat:Connect(function(dt)\n\telapsed += dt\n\tif elapsed < .038 then\n\t\treturn\n\tend\n\tlocal step = elapsed\n\telapsed = 0\n\tif RS:GetAttribute(\"RoundFinished\") then\n\t\tgui:Destroy()\n\t\tconnection:Disconnect()\n\t\treturn\n\tend\n\tlocal char = player.Character\n\tlocal root = char and char:FindFirstChild(\"HumanoidRootPart\")\n\tlocal h = char and char:FindFirstChildOfClass(\"Humanoid\")\n\tlocal track = radio:GetAttribute(\"EmergencyTrack\")\n\tlocal s = track and radio:FindFirstChild(track)\n\tlocal list = track and cues[track]\n\tlocal cue, t\n\tif s and list and s.IsLoaded and s.IsPlaying and root and h and h.Health > 0\n\t\tand not player:GetAttribute(\"RoundEliminated\") and not char:GetAttribute(\"V9Cinematic\")\n\t\tand (root.Position - radio.Position).Magnitude < 37 then\n\t\tt = s.TimePosition\n\t\tcue = findCue(list, t)\n\tend\n\tif not cue then\n\t\tif not h or h.Health <= 0 or player:GetAttribute(\"RoundEliminated\") then\n\t\t\tshow(0)\n\t\telse\n\t\t\tshow(math.max(0, opacity - step / .35))\n\t\tend\n\t\treturn\n\tend\n\tlocal txt = markup(cue[3], t)\n\tif txt ~= previousMarkup then\n\t\tlabel.Text = txt\n\t\tpreviousMarkup = txt\n\tend\n\tshow(math.clamp(math.min((t - cue[1]) / .25, (cue[2] - t) / .35), 0, 1))\nend)\n"
      },
      {
        "name": "DoorCutsceneClient.luau",
        "path": "StarterPlayer.StarterPlayerScripts.DoorCutsceneClient · LocalScript",
        "description": "Управление интерфейсом и положением руки в кат-сцене",
        "code": "local function toggleBars(show)\n\tlocal time = TweenInfo.new(0.6, Enum.EasingStyle.Cubic, Enum.EasingDirection.Out)\n\tlocal pos1 = show and UDim2.new(0, 0, 0, 0) or UDim2.new(0, 0, -0.15, 0)\n\tlocal tw1 = TweenService:Create(topBar, time, {Position = pos1})\n\ttw1:Play()\n\tlocal pos2 = show and UDim2.new(0, 0, 0.92, 0) or UDim2.new(0, 0, 1.05, 0)\n\tlocal tw2 = TweenService:Create(bottomBar, time, {Position = pos2})\n\ttw2:Play()\nend\n\nlocal hiddenGuis = {}\n\nlocal function hideAllGuis()\n\ttable.clear(hiddenGuis)\n\tfor _, gui in ipairs(playerGui:GetChildren()) do\n\t\tif gui:IsA(\"ScreenGui\") and gui ~= cinemaGui and gui.Enabled then\n\t\t\thiddenGuis[gui] = true\n\t\t\tgui.Enabled = false\n\t\tend\n\tend\n\tpcall(function()\n\t\tStarterGui:SetCoreGuiEnabled(Enum.CoreGuiType.All, false)\n\tend)\nend\n\nlocal function restoreAllGuis()\n\tfor gui, _ in pairs(hiddenGuis) do\n\t\tif gui and gui.Parent then\n\t\t\tgui.Enabled = true\n\t\tend\n\tend\n\ttable.clear(hiddenGuis)\n\tpcall(function()\n\t\tStarterGui:SetCoreGuiEnabled(Enum.CoreGuiType.All, true)\n\tend)\nend\n\nlocal function smooth(t)\n\treturn t * t * (3 - 2 * t)\nend\n\nlocal function solveShoulderToHandle(torso, handlePos, sh, tug)\n\ttug = tug or 0\n\tlocal shPos = torso.CFrame:PointToWorldSpace(Vector3.new(1.0, 0.5, 0))\n\tlocal offset = handlePos - shPos\n\tlocal dir = if offset.Magnitude > .01 then offset.Unit else torso.CFrame.LookVector\n\tlocal center = handlePos - (dir * 1.0)\n\tlocal up = -dir\n\tlocal ref = torso.CFrame.LookVector\n\tlocal right = up:Cross(ref)\n\tif right.Magnitude < .001 then\n\t\tright = torso.CFrame.RightVector\n\tend\n\tright = right.Unit\n\tlocal forward = right:Cross(up).Unit\n\tlocal rot = CFrame.fromMatrix(center, right, up, forward)\n\tif tug ~= 0 then\n\t\trot = rot * CFrame.Angles(0, math.rad(tug), 0)\n\tend\n\treturn torso.CFrame:Inverse() * rot * sh.C1\nend\n\nlocal function upright(v, fb)\n\tlocal flat = v * Vector3.new(1, 0, 1)\n\treturn if flat.Magnitude > .01 then flat.Unit else fb\nend\n"
      }
    ]
  },
  {
    "id": "LowerRooms",
    "title": "Lower Rooms",
    "genre": "Хоррор · генерация уровней",
    "hero": "assets/LowerRooms/05_GeneratedRoom.jpg",
    "desc": "Я написал генератор комнат, который запоминает последние помещения и временно исключает их из выбора. Ещё сделал укрытия. Если игрок задержится в шкафу, он получит предупреждение и несколько секунд на выход.",
    "tags": [
      "Генерация комнат",
      "Инвентарь",
      "Укрытия"
    ],
    "images": [
      {
        "src": "assets/LowerRooms/01_Lobby.jpg",
        "caption": "Стартовое помещение",
        "kind": "game"
      },
      {
        "src": "assets/LowerRooms/02_EquippedKey.jpg",
        "caption": "Ключ и инвентарь",
        "kind": "game"
      },
      {
        "src": "assets/LowerRooms/03_BarricadedDoor.jpg",
        "caption": "Заблокированная дверь",
        "kind": "game"
      },
      {
        "src": "assets/LowerRooms/04_Passage.jpg",
        "caption": "Открытая дверь",
        "kind": "game"
      },
      {
        "src": "assets/LowerRooms/05_GeneratedRoom.jpg",
        "caption": "Сгенерированная комната",
        "kind": "game"
      },
      {
        "src": "assets/LowerRooms/06_Locker.jpg",
        "caption": "Шкаф для укрытия",
        "kind": "game"
      },
      {
        "src": "assets/LowerRooms/07_InsideLocker.jpg",
        "caption": "Вид из укрытия",
        "kind": "game"
      },
      {
        "src": "assets/LowerRooms/08_VendingMachine.jpg",
        "caption": "Торговый автомат",
        "kind": "game"
      }
    ],
    "codes": [
      {
        "name": "RoomManager.luau",
        "path": "ServerScriptService.RoomManager · Script",
        "description": "Выбор следующей комнаты без частых повторов",
        "code": "local function pickRandomRoomWithoutRepeat(pool)\n\tif not pool or #pool == 0 then\n\t\treturn nil\n\tend\n\tif #pool == 1 then\n\t\treturn pool[1]\n\tend\n\tlocal rooms = {}\n\tfor _, room in ipairs(pool) do\n\t\tlocal db = false\n\t\tfor _, name in ipairs(recentTemplates) do\n\t\t\tif name == room.Name then\n\t\t\t\tdb = true\n\t\t\t\tbreak\n\t\t\tend\n\t\tend\n\t\tif not db then\n\t\t\ttable.insert(rooms, room)\n\t\tend\n\tend\n\tif #rooms == 0 then\n\t\trooms = pool\n\t\trecentTemplates = {}\n\tend\n\tlocal sel = rooms[math.random(1, #rooms)]\n\ttable.insert(recentTemplates, sel.Name)\n\tif #recentTemplates > math.clamp(#pool - 1, 1, 3) then\n\t\ttable.remove(recentTemplates, 1)\n\tend\n\treturn sel\nend\n"
      },
      {
        "name": "GlobalLockerService.luau",
        "path": "ServerScriptService.GlobalLockerService · Script",
        "description": "Вход в шкаф, блокировка движения и таймер укрытия",
        "code": "local function EnterLocker(data, char)\n\tif not char or not char:FindFirstChild(\"HumanoidRootPart\") then\n\t\treturn\n\tend\n\tif char:FindFirstChild(\"CantHide\") or char:GetAttribute(\"CantHideAnywhere\") == true then\n\t\treturn\n\tend\n\tlocal hrp = char.HumanoidRootPart\n\tlocal hum = char:FindFirstChildOfClass(\"Humanoid\")\n\tlocal point = data.ClosetPoint\n\tlocal prompt = data.Prompt\n\tlocal pl = Players:GetPlayerFromCharacter(char)\n\tif hum then\n\t\thum:UnequipTools()\n\tend\n\tTagSYS(char, \"Hidden\", false)\n\tTagSYS(char, \"CameraLocked\", false)\n\tdata.IsOccupied = true\n\tdata.CanInteract = false\n\tdata.PersonHiding = char\n\tif pl then\n\t\tplayerInLocker[pl] = data\n\tend\n\tif prompt then\n\t\tprompt.Enabled = false\n\tend\n\tAnimateDoor(data, \"Open\")\n\ttask.wait(0.38)\n\tif hum then\n\t\thum.WalkSpeed = 0\n\t\thum.JumpPower = 0\n\t\thum.JumpHeight = 0\n\t\thum.AutoRotate = false\n\tend\n\thrp.CFrame = point.CFrame\n\thrp.Anchored = true\n\ttask.delay(0.5, function()\n\t\tif data.IsOccupied and data.PersonHiding == char then\n\t\t\tdata.CanInteract = true\n\t\tend\n\tend)\n\ttask.wait(0.08)\n\tAnimateDoor(data, \"Close\")\n\tstopHideTimer(data)\n\tdata.HideThread = task.spawn(function()\n\t\ttask.wait(HIDE_SAFE_TIME)\n\t\tif data.IsOccupied and data.PersonHiding == char then\n\t\t\tif pl then\n\t\t\t\tpanicRemote:FireClient(pl, true)\n\t\t\tend\n\t\t\ttask.wait(HIDE_ESCAPE_WINDOW)\n\t\t\tif data.IsOccupied and data.PersonHiding == char then\n\t\t\t\tejectPlayerByHide(data, char)\n\t\t\tend\n\t\tend\n\tend)\n\ttask.wait(0.55)\n\tFadeVignette(char, true)\nend\n"
      },
      {
        "name": "HideController.luau",
        "path": "StarterPlayer.StarterPlayerScripts.HideController · LocalScript",
        "description": "Фиксация камеры и выход из укрытия по движению",
        "code": "local function lockCamera(en)\n\tif en then\n\t\tisCameraLocked = true\n\t\tcamera.CameraType = Enum.CameraType.Scriptable\n\t\tif cameraConnection then\n\t\t\tcameraConnection:Disconnect()\n\t\tend\n\t\tcameraConnection = RunService.RenderStepped:Connect(function()\n\t\t\tlocal char = player.Character\n\t\t\tif char and char:FindFirstChild(\"HumanoidRootPart\") and char:FindFirstChild(\"Head\") and char:FindFirstChild(\"Humanoid\") then\n\t\t\t\tlocal pos = char.Head.Position\n\t\t\t\tlocal cf = char.HumanoidRootPart.CFrame\n\t\t\t\tlocal hum = char.Humanoid\n\t\t\t\tlocal offset = hum.CameraOffset.Z\n\t\t\t\tlocal dir = cf.LookVector * (-offset)\n\t\t\t\tlocal camPos = pos + dir\n\t\t\t\tcamera.CFrame = CFrame.new(camPos, camPos + cf.LookVector)\n\t\t\tend\n\t\tend)\n\telse\n\t\tisCameraLocked = false\n\t\tif cameraConnection then\n\t\t\tcameraConnection:Disconnect()\n\t\t\tcameraConnection = nil\n\t\tend\n\t\tcamera.CameraType = Enum.CameraType.Custom\n\tend\nend\n\nlocal function triggerExit()\n\tif (isHidden or isCameraLocked) and not exitDebounce then\n\t\texitDebounce = true\n\t\texitRemote:FireServer()\n\tend\nend\n\nUserInputService.InputBegan:Connect(function(input, gp)\n\tif input.KeyCode == Enum.KeyCode.W or input.KeyCode == Enum.KeyCode.Up then\n\t\ttriggerExit()\n\tend\nend)\n\nlocal function cancelHintTimer()\n\tif hintDelayThread then\n\t\ttask.cancel(hintDelayThread)\n\t\thintDelayThread = nil\n\tend\nend\n\nlocal function startMovementWatcher(char)\n\tif moveConnection then\n\t\tmoveConnection:Disconnect()\n\tend\n\tlocal hum = char:WaitForChild(\"Humanoid\")\n\tlocal hrp = char:WaitForChild(\"HumanoidRootPart\")\n\tmoveConnection = RunService.Heartbeat:Connect(function()\n\t\tif (isHidden or isCameraLocked) and not exitDebounce then\n\t\t\tif hum.MoveDirection.Magnitude > 0.15 then\n\t\t\t\tlocal dot = hum.MoveDirection:Dot(hrp.CFrame.LookVector)\n\t\t\t\tif dot > 0.35 then\n\t\t\t\t\ttriggerExit()\n\t\t\t\tend\n\t\t\tend\n\t\tend\n\tend)\nend\n"
      },
      {
        "name": "ItemSystemServer.luau",
        "path": "ServerScriptService.ItemSystemServer · Script",
        "description": "Проверка фонарика на сервере и подсчёт предметов",
        "code": "flashlightToggleRemote.OnServerEvent:Connect(function(pl, tool, en)\n\tif not tool or not tool:IsA(\"Tool\") then\n\t\treturn\n\tend\n\tif tool.Parent ~= pl.Character then\n\t\treturn\n\tend\n\tlocal bulb = tool:FindFirstChild(\"Bulb\", true)\n\tlocal light = bulb and bulb:FindFirstChildWhichIsA(\"SpotLight\")\n\tif light then\n\t\tlight.Enabled = en\n\tend\nend)\n\nlocal function countItem(pl, name)\n\tlocal n = 0\n\tlocal char = pl.Character\n\tlocal bp = pl:FindFirstChild(\"Backpack\")\n\tif char then\n\t\tfor _, item in ipairs(char:GetChildren()) do\n\t\t\tif item:IsA(\"Tool\") and item.Name:lower() == name:lower() then\n\t\t\t\tn += 1\n\t\t\tend\n\t\tend\n\tend\n\tif bp then\n\t\tfor _, item in ipairs(bp:GetChildren()) do\n\t\t\tif item:IsA(\"Tool\") and item.Name:lower() == name:lower() then\n\t\t\t\tn += 1\n\t\t\tend\n\t\tend\n\tend\n\treturn n\nend\n"
      },
      {
        "name": "DoorsInventory.luau",
        "path": "StarterPlayer.StarterPlayerScripts.DoorsInventory · LocalScript",
        "description": "Типы предметов, стаки и наличие заряда",
        "code": "local function getItemConfig(tool)\n\tif not tool then\n\t\treturn nil\n\tend\n\tlocal name = tool.Name:lower()\n\tlocal typ = tool:GetAttribute(\"ItemType\")\n\tif typ == \"Key\" or string.find(name, \"key\") or string.find(name, \"ключ\") then\n\t\treturn { Type = \"Key\", CanStack = false, MaxStack = 1, HasCharge = false }\n\tend\n\tif typ == \"Light\"\n\t\tor string.find(name, \"flashlight\")\n\t\tor string.find(name, \"lighter\")\n\t\tor string.find(name, \"фонар\")\n\t\tor string.find(name, \"зажигал\") then\n\t\treturn { Type = \"Light\", CanStack = false, MaxStack = 1, HasCharge = true }\n\tend\n\tif typ == \"Fluid\" or string.find(name, \"fluid\") or string.find(name, \"бензин\") then\n\t\treturn { Type = \"Consumable\", CanStack = false, MaxStack = 1, HasCharge = false }\n\tend\n\tif typ == \"Bandage\" or string.find(name, \"bandage\") or string.find(name, \"бинт\") then\n\t\treturn { Type = \"Consumable\", CanStack = true, MaxStack = 3, HasCharge = false }\n\tend\n\treturn { Type = \"Consumable\", CanStack = true, MaxStack = MAX_STACK, HasCharge = false }\nend\n"
      }
    ]
  },
  {
    "id": "LightInRoom",
    "title": "Room light",
    "genre": "Хоррор · несколько режимов",
    "hero": "assets/LightInRoom/04_RulesFolder.jpg",
    "desc": "Я сделал архив концовок и связал его с выбором режима. Например, после обычной концовки открывается Blood Moon. Прогресс сохраняется между игровыми сессиями.",
    "tags": [
      "Pathfinding",
      "DataStore",
      "Интерфейс"
    ],
    "images": [
      {
        "src": "assets/LightInRoom/01_Modes.jpg",
        "caption": "Выбор игрового режима",
        "kind": "game"
      },
      {
        "src": "assets/LightInRoom/02_EndingsArchive.jpg",
        "caption": "Архив концовок",
        "kind": "game"
      },
      {
        "src": "assets/LightInRoom/03_Workwear.jpg",
        "caption": "Начало игрового раунда",
        "kind": "game"
      },
      {
        "src": "assets/LightInRoom/04_RulesFolder.jpg",
        "caption": "Папка с правилами",
        "kind": "game"
      },
      {
        "src": "assets/LightInRoom/05_Rules.jpg",
        "caption": "Правила игры",
        "kind": "game"
      }
    ],
    "codes": [
      {
        "name": "BloodDayPatrol.luau",
        "path": "ServerScriptService.BloodDayPatrol · ModuleScript",
        "description": "Проверка препятствий и построение маршрута",
        "code": "function Patrol:ground(pos)\n\treturn Vector3.new(pos.X, self.floorY + self.footOffset + 0.045, pos.Z)\nend\n\nfunction Patrol:withinRoom(pos)\n\tlocal lp = self.floorPart.CFrame:PointToObjectSpace(pos)\n\treturn math.abs(lp.X) <= self.floorPart.Size.X / 2 - 1.8\n\t\tand math.abs(lp.Z) <= self.floorPart.Size.Z / 2 - 1.8\nend\n\nfunction Patrol:clearSegment(from, to)\n\tlocal dir = horizontal(to - from)\n\tif dir.Magnitude < 0.01 then\n\t\treturn true\n\tend\n\tlocal center = Vector3.new(from.X, self.floorY + 3.56, from.Z)\n\treturn self:withinRoom(to)\n\t\tand not workspace:Blockcast(CFrame.new(center), Vector3.new(3.66, 6.90, 3.66), dir, self.cast)\nend\n\nfunction Patrol:routeTo(dest)\n\tdest = self:ground(dest)\n\tlocal from = self:ground(self.root.Position)\n\ttable.clear(self.points)\n\tself.goal = nil\n\tif self:clearSegment(from, dest) then\n\t\tself.points[1] = dest\n\telse\n\t\tlocal p1 = Vector3.new(from.X, self.floorY + 0.15, from.Z)\n\t\tlocal p2 = Vector3.new(dest.X, self.floorY + 0.15, dest.Z)\n\t\tlocal ok = pcall(self.path.ComputeAsync, self.path, p1, p2)\n\t\tif not ok or self.path.Status ~= Enum.PathStatus.Success then\n\t\t\treturn false\n\t\tend\n\t\tlocal prev = from\n\t\tfor i, wp in self.path:GetWaypoints() do\n\t\t\tlocal p = self:ground(wp.Position)\n\t\t\tif i == 1 and (prev - p).Magnitude < 0.65 then\n\t\t\t\tcontinue\n\t\t\tend\n\t\t\tif not self:clearSegment(prev, p) then\n\t\t\t\ttable.clear(self.points)\n\t\t\t\treturn false\n\t\t\tend\n\t\t\tself.points[#self.points + 1] = p\n\t\t\tprev = p\n\t\tend\n\t\tif (prev - dest).Magnitude > 0.7 then\n\t\t\tif not self:clearSegment(prev, dest) then\n\t\t\t\ttable.clear(self.points)\n\t\t\t\treturn false\n\t\t\tend\n\t\t\tself.points[#self.points + 1] = dest\n\t\tend\n\tend\n\tself.index = 1\n\tself.goal = self.points[1]\n\treturn self.goal ~= nil\nend\n"
      },
      {
        "name": "HorrorEndingsService.luau",
        "path": "ServerScriptService.HorrorEndingsService · Script",
        "description": "Загрузка, объединение и синхронизация прогресса",
        "code": "local function readMap(val)\n\tlocal out = {}\n\tif type(val) ~= \"table\" then\n\t\treturn out\n\tend\n\tfor id, e in (type(val.unlocked) == \"table\" and val.unlocked or val) do\n\t\tif Catalog.ById[id] then\n\t\t\tif type(e) == \"table\" then\n\t\t\t\tout[id] = {count = math.max(1, tonumber(e.count) or 1), firstAt = tonumber(e.firstAt) or os.time()}\n\t\t\telseif e == true then\n\t\t\t\tout[id] = {count = 1, firstAt = os.time()}\n\t\t\tend\n\t\tend\n\tend\n\treturn out\nend\n\nlocal function applyDelta(map, delta)\n\tfor id, e in delta do\n\t\tlocal prev = map[id]\n\t\tmap[id] = {\n\t\t\tcount = (prev and prev.count or 0) + e.count,\n\t\t\tfirstAt = prev and math.min(prev.firstAt, e.firstAt) or e.firstAt,\n\t\t}\n\tend\nend\n\nlocal function visibleEndings(st)\n\tlocal view = table.clone(st.saved)\n\tif st.flight then\n\t\tapplyDelta(view, st.flight.delta)\n\tend\n\tapplyDelta(view, st.pending)\n\treturn view\nend\n\nlocal function sync(pl, st, data)\n\tif pl.Parent ~= Players then\n\t\treturn\n\tend\n\tdata.unlocked = visibleEndings(st)\n\tlocal bm, nightmare = ModeProgression.unlocks(data.unlocked)\n\tpl:SetAttribute(\"RoomBloodMoonUnlocked\", bm)\n\tpl:SetAttribute(\"RoomNightmareUnlocked\", nm)\n\tpl:SetAttribute(\"RoomProgressLoaded\", not st.loading)\n\tsyncEvent:FireClient(pl, data)\nend\n\nlocal function getState(pl)\n\tlocal uid = pl.UserId\n\tif states[uid] then\n\t\treturn states[uid]\n\tend\n\tlocal st = {\n\t\tkey = \"plr_\" .. tostring(uid),\n\t\tuid = uid,\n\t\tpending = {},\n\t\tsaved = {},\n\t\tawarded = {},\n\t\tflight = nil,\n\t\tloading = true,\n\t\tsaving = false,\n\t}\n\tstates[uid] = st\n\ttask.spawn(function()\n\t\tif store and uid > 0 then\n\t\t\tlocal ok, value = pcall(store.GetAsync, store, st.key)\n\t\t\tif ok then\n\t\t\t\tst.saved = readMap(val)\n\t\t\tend\n\t\tend\n\t\tst.loading = false\n\t\tsync(pl, st, {mode = \"Sync\"})\n\tend)\n\treturn st\nend\n"
      },
      {
        "name": "RoomModeProgression.luau",
        "path": "ReplicatedStorage.RoomModeProgression · ModuleScript",
        "description": "Проверка доступности игровых режимов",
        "code": "local Progression = {}\n\nfunction Progression.unlocks(ends)\n\treturn ends.NormalDawn ~= nil, ends.BloodMoonTrue ~= nil or ends.LastSignal ~= nil\nend\n\nfunction Progression.canSelect(pl, mode)\n\tif mode == \"Normal\" then\n\t\treturn true\n\tend\n\tif mode == \"BloodMoon\" then\n\t\treturn pl:GetAttribute(\"RoomBloodMoonUnlocked\") == true\n\tend\n\tif mode == \"Nightmare\" then\n\t\treturn pl:GetAttribute(\"RoomNightmareUnlocked\") == true\n\tend\n\treturn false\nend\n\nreturn Progression\n"
      },
      {
        "name": "MainMenuClient.luau",
        "path": "StarterGui.MainMenuGui.MainMenuClient · LocalScript",
        "description": "Синхронизация концовок и управление окном архива",
        "code": "refreshEndingsArchive()\n\nif endingsSyncEv then\n\tendingsSyncEv.OnClientEvent:Connect(function(v)\n\t\tif type(v) == \"table\" and type(v.unlocked) == \"table\" then\n\t\t\tmergeUnlocked(v.unlocked)\n\t\t\trefreshEndingsArchive()\n\t\tend\n\tend)\nend\n\nif getEndingsFunc then\n\ttask.spawn(function()\n\t\tlocal ok, data = pcall(function()\n\t\t\treturn getEndingsFunc:InvokeServer()\n\t\tend)\n\t\tif ok and type(res) == \"table\" then\n\t\t\tmergeUnlocked(res)\n\t\t\trefreshEndingsArchive()\n\t\tend\n\tend)\nend\n\nlocal lastEndBtnAt = 0\n\nlocal function openEndingsModal()\n\tif chosen or not menuReady or os.clock() - lastEndBtnAt < 0.15 then\n\t\treturn\n\tend\n\tlastEndBtnAt = os.clock()\n\tplayMenuHoverTick()\n\trefreshEndingsArchive()\n\tcard.Visible = false\n\tendingsModal.Visible = true\nend\nendingsBtn.Activated:Connect(openEndingsModal)\nendingsBtn.MouseButton1Click:Connect(openEndingsModal)\n\nlocal ebBase = endingsBtn.BackgroundColor3\nendingsBtn.MouseEnter:Connect(function()\n\tendingsBtn.BackgroundColor3 = Color3.fromRGB(34, 34, 42)\n\tplayMenuHoverTick()\nend)\nendingsBtn.MouseLeave:Connect(function()\n\tendingsBtn.BackgroundColor3 = ebBase\nend)\n\nlocal lastCloseAt = 0\n\nlocal function closeEndingsModal()\n\tif os.clock() - lastCloseAt < 0.15 then\n\t\treturn\n\tend\n\tlastCloseAt = os.clock()\n\tplayMenuHoverTick()\n\tendingsModal.Visible = false\n\tif not chosen then\n\t\tcard.Visible = true\n\tend\nend\nmCloseBtn.Activated:Connect(closeEndingsModal)\nmCloseBtn.MouseButton1Click:Connect(closeEndingsModal)\n\nlocal cbBase = mCloseBtn.BackgroundColor3\nmCloseBtn.MouseEnter:Connect(function()\n\tmCloseBtn.BackgroundColor3 = Color3.fromRGB(132, 24, 30)\nend)\nmCloseBtn.MouseLeave:Connect(function()\n\tmCloseBtn.BackgroundColor3 = cbBase\nend)\n"
      },
      {
        "name": "RoomScreenLayout.luau",
        "path": "ReplicatedStorage.RoomScreenLayout · ModuleScript",
        "description": "Безопасная область интерфейса и обновление размеров",
        "code": "local GS = game:GetService(\"GuiService\")\n\nlocal ScreenLayout = {}\n\nfunction ScreenLayout.useFullScreen(gui: ScreenGui)\n\tgui.ScreenInsets = Enum.ScreenInsets.None\n\tgui.ClipToDeviceSafeArea = false\n\tgui.SafeAreaCompatibility = Enum.SafeAreaCompatibility.None\nend\n\nfunction ScreenLayout.safeContent(p: GuiBase2d, z: number): Frame\n\tlocal fr = Instance.new(\"Frame\")\n\tfr.Name = \"SafeContent\"\n\tfr.BackgroundTransparency = 1\n\tfr.BorderSizePixel = 0\n\tfr.Active = false\n\tfr.ZIndex = z\n\tfr.Parent = p\n\tlocal function update()\n\t\tlocal full = GS:GetInsetArea(Enum.ScreenInsets.None)\n\t\tlocal safe = GS:GetInsetArea(Enum.ScreenInsets.DeviceSafeInsets)\n\t\tlocal pos = safe.Min - full.Min\n\t\tfr.Position = UDim2.fromOffset(pos.X, pos.Y)\n\t\tfr.Size = UDim2.fromOffset(safe.Width, safe.Height)\n\tend\n\tlocal cons = {\n\t\tp:GetPropertyChangedSignal(\"AbsoluteSize\"):Connect(update),\n\t\tp:GetPropertyChangedSignal(\"AbsolutePosition\"):Connect(update),\n\t\tGS:GetPropertyChangedSignal(\"TopbarInset\"):Connect(update),\n\t}\n\tfr.Destroying:Once(function()\n\t\tfor _, con in cons do\n\t\t\tcon:Disconnect()\n\t\tend\n\tend)\n\tupdate()\n\treturn fr\nend\n\nreturn ScreenLayout\n"
      }
    ]
  }
];
