import React, { useState, useEffect, useCallback, useRef } from 'react'
import { io } from 'socket.io-client'
import { Button } from '@/components/ui/button.jsx'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card.jsx'
import { Badge } from '@/components/ui/badge.jsx'
import { Input } from '@/components/ui/input.jsx'
import { Label } from '@/components/ui/label.jsx'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog.jsx'
import { ScrollArea } from '@/components/ui/scroll-area.jsx'
import { Textarea } from '@/components/ui/textarea.jsx'
import { Play, Pause, RotateCcw, Shuffle, UserPlus, Edit2, Trash2, Settings, Trophy, Wifi, WifiOff, MessageCircle, Send, Crown, User, Phone } from 'lucide-react'
import './App.css'

// Componente da cartela de bingo
const BingoCard = ({ player, onManualMark, drawnNumbers, isConnected, isAdmin, isDrawing, winners = [] }) => {
  if (!player || !player.card) return null

  const isWinner = winners.includes(player.id)

  const getNumberColumn = (number) => {
    if (number >= 1 && number <= 15) return 'B'
    if (number >= 16 && number <= 30) return 'I'
    if (number >= 31 && number <= 45) return 'N'
    if (number >= 46 && number <= 60) return 'G'
    if (number >= 61 && number <= 75) return 'O'
    return ''
  }

  const getCellColor = (cell) => {
    if (cell.is_free) return 'bg-green-500 text-white'
    if (cell.marked) {
      if (drawnNumbers.includes(cell.number)) {
        return 'bg-blue-500 text-white'
      } else {
        return 'bg-gray-500 text-white'
      }
    } else if (drawnNumbers.includes(cell.number)) {
      return 'bg-yellow-300 text-black'
    }
    return 'bg-white text-black border-gray-300'
  }

  return (
    <div className={`p-4 border-4 rounded-lg shadow-sm transition-all duration-500 ${
      isWinner 
        ? 'bg-gradient-to-br from-yellow-50 to-orange-50 border-yellow-400 shadow-lg winner-card' 
        : 'bg-white border-gray-200'
    }`}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <h3 className={`font-semibold text-lg ${isWinner ? 'text-yellow-700' : ''}`}>
            {player.name}
          </h3>
          {isWinner && (
            <div className="flex items-center gap-1 bg-yellow-400 text-yellow-900 px-2 py-1 rounded-full text-xs font-bold winner-badge">
              <Trophy className="h-3 w-3" />
              VENCEDOR!
            </div>
          )}
        </div>
        {isAdmin && (
          <div className="flex gap-1 mb-2">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => onManualMark('edit', player.id)}
              disabled={!isConnected}
              title="Apenas organizador pode editar"
            >
              <Edit2 className="h-4 w-4" />
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => onManualMark('remove', player.id)}
              disabled={!isConnected}
              title="Apenas organizador pode remover"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
        
      {/* Botão para trocar cartela */}
      <div className="flex justify-center mb-2">
        <Button
          size="sm"
          variant="outline"
          onClick={() => onManualMark('regenerate', player.id)}
          disabled={!isConnected || isDrawing || drawnNumbers.length > 0}
          title={
            isDrawing || drawnNumbers.length > 0 
              ? "Não é possível trocar cartela após o início do sorteio" 
              : "Trocar números da cartela"
          }
          className="text-xs"
        >
          <Shuffle className="h-3 w-3 mr-1" />
          Trocar Cartela
        </Button>
      </div>
      
      {/* Cabeçalho BINGO */}
      <div className="grid grid-cols-5 gap-1 mb-2">
        {['B', 'I', 'N', 'G', 'O'].map((letter) => (
          <div key={letter} className={`text-white text-center py-2 font-bold text-lg ${
            isWinner ? 'bg-yellow-600' : 'bg-blue-600'
          }`}>
            {letter}
          </div>
        ))}
      </div>
      
      {/* Cartela */}
      <div className="grid grid-cols-5 gap-1">
        {player.card.map((row, rowIndex) =>
          row.map((cell, colIndex) => (
            <button
              key={`${rowIndex}-${colIndex}`}
              className={`aspect-square border-2 text-sm font-semibold transition-colors ${getCellColor(cell)} ${
                isWinner ? 'ring-2 ring-yellow-400' : ''
              }`}
              onClick={() => isAdmin && onManualMark('mark', player.id, rowIndex, colIndex)}
              disabled={!isConnected || !isAdmin}
              title={!isAdmin ? "Apenas organizador pode marcar cartelas" : ""}
            >
              {cell.number}
            </button>
          ))
        )}
      </div>
      
      {isWinner && (
        <div className="mt-3 text-center">
          <div className="inline-flex items-center gap-2 bg-gradient-to-r from-yellow-400 to-orange-400 text-yellow-900 px-4 py-2 rounded-full font-bold text-sm shadow-lg winner-badge">
            <Trophy className="h-4 w-4" />
            🎉 PARABÉNS! VOCÊ GANHOU! 🎉
          </div>
        </div>
      )}
    </div>
  )
}

// Componente para adicionar/editar jogador
const PlayerDialog = ({ isOpen, onClose, onSave, initialName, title }) => {
  const [name, setName] = useState(initialName || '')
  
  useEffect(() => {
    setName(initialName)
  }, [initialName])
  
  const handleSave = () => {
    if (name.trim()) {
      onSave(name.trim())
      setName('')
      onClose()
    }
  }
  
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <Input
            placeholder="Nome do jogador"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSave()}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button onClick={handleSave} disabled={!name.trim()}>
              Salvar
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// Componente para configurar prêmio
const PrizeConfigDialog = ({ isOpen, onClose, basePrize, prizeMultiplier, onSave }) => {
  const [tempBasePrize, setTempBasePrize] = useState(basePrize)
  const [tempMultiplier, setTempMultiplier] = useState(prizeMultiplier)
  
  useEffect(() => {
    setTempBasePrize(basePrize)
    setTempMultiplier(prizeMultiplier)
  }, [basePrize, prizeMultiplier])
  
  const handleSave = () => {
    onSave(tempBasePrize, tempMultiplier)
    onClose()
  }
  
  const calculatePreview = (numPlayers) => {
    if (numPlayers === 1) return tempBasePrize
    return tempBasePrize + (numPlayers - 1) * tempMultiplier * tempBasePrize
  }
  
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-yellow-500" />
            Configurar Prêmio
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="basePrize">Valor Base do Prêmio (R$)</Label>
            <Input
              id="basePrize"
              type="number"
              step="0.01"
              min="0"
              value={tempBasePrize}
              onChange={(e) => setTempBasePrize(parseFloat(e.target.value) || 0)}
              placeholder="10.00"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="multiplier">Multiplicador por Jogador Adicional</Label>
            <Input
              id="multiplier"
              type="number"
              step="0.1"
              min="1"
              value={tempMultiplier}
              onChange={(e) => setTempMultiplier(parseFloat(e.target.value) || 1)}
              placeholder="1.5"
            />
            <p className="text-sm text-gray-600">
              Cada jogador adicional multiplica o valor base por este número
            </p>
          </div>
          
          <div className="bg-gray-50 p-4 rounded-lg">
            <h4 className="font-semibold mb-2">Prévia dos Prêmios:</h4>
            <div className="space-y-1 text-sm">
              <div>1 jogador: R$ {calculatePreview(1).toFixed(2)}</div>
              <div>2 jogadores: R$ {calculatePreview(2).toFixed(2)}</div>
              <div>3 jogadores: R$ {calculatePreview(3).toFixed(2)}</div>
              <div>4 jogadores: R$ {calculatePreview(4).toFixed(2)}</div>
              <div>5 jogadores: R$ {calculatePreview(5).toFixed(2)}</div>
            </div>
          </div>
          
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button onClick={handleSave}>
              Salvar Configuração
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// Componente para configurar WhatsApp
const WhatsAppConfigDialog = ({ isOpen, onClose, whatsappNumber, whatsappMessage, onSave }) => {
  const [tempNumber, setTempNumber] = useState(whatsappNumber)
  const [tempMessage, setTempMessage] = useState(whatsappMessage)
  
  useEffect(() => {
    setTempNumber(whatsappNumber)
    setTempMessage(whatsappMessage)
  }, [whatsappNumber, whatsappMessage])
  
  const handleSave = () => {
    onSave(tempNumber, tempMessage)
    onClose()
  }
  
  const formatPhoneNumber = (value) => {
    // Remove tudo que não é número
    const numbers = value.replace(/\D/g, '')
    
    // Limita a 13 dígitos (código do país + DDD + número)
    const limited = numbers.slice(0, 13)
    
    // Formata o número
    if (limited.length <= 2) {
      return limited
    } else if (limited.length <= 4) {
      return `${limited.slice(0, 2)} ${limited.slice(2)}`
    } else if (limited.length <= 9) {
      return `${limited.slice(0, 2)} ${limited.slice(2, 4)} ${limited.slice(4)}`
    } else {
      return `${limited.slice(0, 2)} ${limited.slice(2, 4)} ${limited.slice(4, 9)}-${limited.slice(9)}`
    }
  }
  
  const handleNumberChange = (e) => {
    const formatted = formatPhoneNumber(e.target.value)
    setTempNumber(formatted.replace(/\D/g, '')) // Salva apenas números
  }
  
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Phone className="h-5 w-5 text-green-500" />
            Configurar WhatsApp
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="whatsappNumber">Número do WhatsApp (com código do país)</Label>
            <Input
              id="whatsappNumber"
              type="text"
              value={formatPhoneNumber(tempNumber)}
              onChange={handleNumberChange}
              placeholder="55 11 99999-9999"
              maxLength={18}
            />
            <p className="text-sm text-gray-600">
              Exemplo: 5511999999999 (Brasil + DDD + número)
            </p>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="whatsappMessage">Mensagem padrão</Label>
            <Textarea
              id="whatsappMessage"
              value={tempMessage}
              onChange={(e) => setTempMessage(e.target.value)}
              placeholder="Olá! Gostaria de comprar uma cartela para o Bingo do Rony!"
              rows={3}
              maxLength={500}
            />
            <p className="text-sm text-gray-600">
              Esta mensagem será enviada automaticamente quando alguém clicar em "Comprar Cartela"
            </p>
          </div>
          
          <div className="bg-green-50 p-4 rounded-lg">
            <h4 className="font-semibold mb-2 text-green-800">Prévia do link:</h4>
            <p className="text-sm text-green-700 break-all">
              https://wa.me/{tempNumber}?text={encodeURIComponent(tempMessage)}
            </p>
          </div>
          
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button onClick={handleSave} className="bg-green-600 hover:bg-green-700">
              Salvar Configuração
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function App() {
  // Estados do jogo
  const [gameState, setGameState] = useState({
    players: [],
    drawn_numbers: [],
    current_number: null,
    is_drawing: false,
    winners: [],
    base_prize: 10.00,
    prize_multiplier: 1.5,
    whatsapp_number: '5511999999999',
    whatsapp_message: 'Olá! Gostaria de comprar uma cartela para o Bingo do Rony!',
    chat_messages: []
  })
  
  // Estados da interface
  const [showPlayerDialog, setShowPlayerDialog] = useState(false)
  const [editingPlayer, setEditingPlayer] = useState(null)
  const [showPrizeDialog, setShowPrizeDialog] = useState(false)
  const [showWhatsAppDialog, setShowWhatsAppDialog] = useState(false)
  const [showChat, setShowChat] = useState(false)
  const [socket, setSocket] = useState(null)
  const [isConnected, setIsConnected] = useState(false)
  
  // Estados de usuário
  const [userInfo, setUserInfo] = useState({
    user_id: null,
    is_admin: false,
    name: '',
    session_token: null
  })
  const [chatMessage, setChatMessage] = useState('')
  const [showNameDialog, setShowNameDialog] = useState(false)
  
  // Estados de reconexão
  const [isReconnecting, setIsReconnecting] = useState(false)
  const [reconnectAttempts, setReconnectAttempts] = useState(0)
  const maxReconnectAttempts = 5

  // Refs para controlar anúncios de jogadores
  const prevPlayersRef = useRef([])
  const isInitialLoadRef = useRef(true)
  
  // Estados de voz
  const [voiceEnabled, setVoiceEnabled] = useState(false)
  const [voiceVolume, setVoiceVolume] = useState(0.8)
  const [voiceRate, setVoiceRate] = useState(1.0)
  const [voicePitch, setVoicePitch] = useState(1.0)
  
  // Estados de autenticação
  const [showAuthDialog, setShowAuthDialog] = useState(false)
  const [authPassword, setAuthPassword] = useState('')
  const [authName, setAuthName] = useState('')
  const [authError, setAuthError] = useState('')

  // Funções de gerenciamento de sessão
  const saveSessionToken = (token) => {
    if (token) {
      localStorage.setItem('bingo_session_token', token)
    }
  }
  
  const getSessionToken = () => {
    return localStorage.getItem('bingo_session_token')
  }
  
  const clearSessionToken = () => {
    localStorage.removeItem('bingo_session_token')
  }
  
  const handleReconnection = useCallback(() => {
    if (reconnectAttempts >= maxReconnectAttempts) {
      console.log('Máximo de tentativas de reconexão atingido')
      setIsReconnecting(false)
      return
    }
    
    setIsReconnecting(true)
    setReconnectAttempts(prev => prev + 1)
    
    setTimeout(() => {
      if (socket && !socket.connected) {
        console.log(`Tentativa de reconexão ${reconnectAttempts + 1}/${maxReconnectAttempts}`)
        socket.connect()
      }
    }, 2000 * reconnectAttempts) // Delay progressivo
  }, [socket, reconnectAttempts, maxReconnectAttempts])

  // Conectar ao servidor WebSocket
  useEffect(() => {
    // Detectar se estamos em desenvolvimento ou produção
    const serverUrl = window.location.hostname === 'localhost' 
      ? 'http://localhost:5000' 
      : 'https://lnh8imcjjd8q.manus.space'

    const newSocket = io(serverUrl)
    
    newSocket.on('connect', () => {
      console.log('Conectado ao servidor')
      setIsConnected(true)
      setIsReconnecting(false)
      setReconnectAttempts(0)
    })
    
    newSocket.on('disconnect', () => {
      console.log('Desconectado do servidor')
      setIsConnected(false)
      
      // Tentar reconectar automaticamente
      if (!isReconnecting) {
        handleReconnection()
      }
    })
    
    // Responder à solicitação de token de sessão
    newSocket.on('request_session_token', () => {
      const token = getSessionToken()
      newSocket.emit('session_token', { session_token: token })
    })
    
    // Lidar com nova conexão
    newSocket.on('new_connection', (data) => {
      console.log('Nova conexão:', data)
      if (data.session_token) {
        saveSessionToken(data.session_token)
      }
    })
    
    // Lidar com reconexão bem-sucedida
    newSocket.on('reconnection_success', (data) => {
      console.log('Reconexão bem-sucedida:', data)
      setIsReconnecting(false)
      setReconnectAttempts(0)
      
      if (data.is_admin) {
        speak('Bem-vindo de volta, organizador!', true)
      } else {
        speak('Reconectado com sucesso!', true)
      }
    })
    
    newSocket.on('game_state_update', (newGameState) => {
      console.log('Estado do jogo atualizado:', newGameState)
      setGameState(newGameState)
    })
    
    newSocket.on('user_info', (info) => {
      console.log('Informações do usuário:', info)
      setUserInfo(info)
      
      // Salvar token de sessão se fornecido
      if (info.session_token) {
        saveSessionToken(info.session_token)
      }
      
      if (!info.name || info.name.startsWith('Usuário')) {
        setShowNameDialog(true)
      }
    })
    
    newSocket.on('chat_message', (message) => {
      console.log('Nova mensagem de chat:', message)
      setGameState(prev => ({
        ...prev,
        chat_messages: [...(prev.chat_messages || []), message]
      }))
    })
    
    newSocket.on('error', (error) => {
      console.error('Erro do servidor:', error)
      alert(error.message)
    })
    
    newSocket.on('auth_success', (data) => {
      console.log('Autenticação bem-sucedida:', data)
      setShowAuthDialog(false)
      setAuthError('')
      setAuthPassword('')
      setAuthName('')
      
      // Salvar token de sessão de admin
      if (data.session_token) {
        saveSessionToken(data.session_token)
      }
    })
    
    newSocket.on('auth_error', (error) => {
      console.error('Erro de autenticação:', error)
      setAuthError(error.message)
    })
    
    newSocket.on('name_updated', (data) => {
      console.log('Nome atualizado:', data)
      if (data.session_token) {
        saveSessionToken(data.session_token)
      }
    })
    
    newSocket.on('admin_disconnected', (data) => {
      console.log('Admin desconectado:', data)
      speak('Administrador se desconectou temporariamente', true)
    })
    
    setSocket(newSocket)
    
    return () => {
      newSocket.close()
    }
  }, [handleReconnection])

  // Função para calcular o prêmio total
  const calculateTotalPrize = () => {
    const numPlayers = gameState.players.length
    if (numPlayers <= 1) {
      return gameState.base_prize
    }
    return gameState.base_prize + (numPlayers - 1) * gameState.prize_multiplier * gameState.base_prize
  }

  // Função para obter a letra da coluna do número
  const getNumberColumn = (number) => {
    if (number >= 1 && number <= 15) return 'B'
    if (number >= 16 && number <= 30) return 'I'
    if (number >= 31 && number <= 45) return 'N'
    if (number >= 46 && number <= 60) return 'G'
    if (number >= 61 && number <= 75) return 'O'
    return ''
  }

  // Funções de voz
  const speak = (text, priority = false) => {
    if (!voiceEnabled || !window.speechSynthesis) return
    
    // Se for prioridade, cancela falas anteriores
    if (priority) {
      window.speechSynthesis.cancel()
    }
    
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.volume = voiceVolume
    utterance.rate = voiceRate
    utterance.pitch = voicePitch
    utterance.lang = 'pt-BR'
    
    window.speechSynthesis.speak(utterance)
  }

  const toggleVoice = () => {
    setVoiceEnabled(!voiceEnabled)
    
    if (!voiceEnabled) {
      speak("Voz ativada! Bem-vindos ao Bingo!", true)
    } else {
      window.speechSynthesis.cancel()
    }
  }

  const testVoice = () => {
    if (!voiceEnabled) {
      toggleVoice()
    }
    speak("Testando o sistema de voz do Bingo! Tudo funcionando perfeitamente!", true)
  }

  // Handlers para ações do jogo
  const toggleDrawing = () => {
    if (!socket || !isConnected) return
    
    if (gameState.is_drawing) {
      socket.emit('stop_drawing')
    } else {
      socket.emit('start_drawing')
    }
  }

  const newGame = () => {
    if (!socket || !isConnected) return
    socket.emit('new_game')
  }

  const generateNewCards = () => {
    if (!socket || !isConnected) return
    socket.emit('generate_new_cards')
  }

  const addPlayer = (name) => {
    if (!socket || !isConnected) return
    socket.emit('add_player', { name })
  }

  const editPlayerName = (playerId, newName) => {
    if (!socket || !isConnected) return
    socket.emit('edit_player', { player_id: playerId, name: newName })
  }

  const removePlayer = (playerId) => {
    if (!socket || !isConnected) return
    socket.emit('remove_player', { player_id: playerId })
  }

  const savePrizeConfig = (newBasePrize, newMultiplier) => {
    if (!socket || !isConnected) return
    socket.emit('configure_prize', { 
      base_prize: newBasePrize, 
      prize_multiplier: newMultiplier 
    })
  }

  const saveWhatsAppConfig = (whatsappNumber, whatsappMessage) => {
    if (!socket || !isConnected) return
    socket.emit('configure_whatsapp', { 
      whatsapp_number: whatsappNumber, 
      whatsapp_message: whatsappMessage 
    })
  }

  const openWhatsApp = () => {
    const number = gameState.whatsapp_number.replace(/\D/g, '') // Remove caracteres não numéricos
    const message = encodeURIComponent(gameState.whatsapp_message)
    const whatsappUrl = `https://wa.me/${number}?text=${message}`
    window.open(whatsappUrl, '_blank')
  }

  const sendChatMessage = () => {
    if (!socket || !isConnected || !chatMessage.trim()) return
    socket.emit('send_chat_message', { message: chatMessage.trim() })
    setChatMessage('')
  }

  const setUserName = (name) => {
    if (!socket || !isConnected) return
    socket.emit('set_user_name', { name })
    setShowNameDialog(false)
  }

  const authenticateAsAdmin = () => {
    if (!socket || !isConnected || !authPassword.trim()) return
    socket.emit('authenticate_admin', { 
      password: authPassword.trim(),
      name: authName.trim() || 'Organizador'
    })
  }

  const handleManualMark = (action, playerId, row = null, col = null) => {
    if (!socket || !isConnected) return
    
    if (action === 'mark' && row !== null && col !== null) {
      socket.emit('manual_mark', { player_id: playerId, row, col })
    } else if (action === 'edit') {
      const player = gameState.players.find(p => p.id === playerId)
      if (player) {
        setEditingPlayer(player)
        setShowPlayerDialog(true)
      }
    } else if (action === 'remove') {
      removePlayer(playerId)
    } else if (action === 'regenerate') {
      socket.emit('regenerate_player_card', { player_id: playerId })
    }
  }

  // Organizar números sorteados por coluna
  const organizeDrawnNumbers = () => {
    const organized = { B: [], I: [], N: [], G: [], O: [] }
    gameState.drawn_numbers.forEach(number => {
      const column = getNumberColumn(number)
      organized[column].push(number)
    })
    return organized
  }

  const organizedNumbers = organizeDrawnNumbers()

  // useEffect para detectar novos números sorteados e anunciar por voz
  useEffect(() => {
    if (gameState.current_number && gameState.drawn_numbers.length > 0) {
      const lastDrawnNumber = gameState.drawn_numbers[gameState.drawn_numbers.length - 1]
      if (lastDrawnNumber === gameState.current_number) {
        const letter = getNumberColumn(lastDrawnNumber)
        speak(`${letter} ${lastDrawnNumber}`)
      }
    }
  }, [gameState.current_number, gameState.drawn_numbers])

  // useEffect para anunciar eventos do jogo
  useEffect(() => {
    if (gameState.is_drawing && gameState.drawn_numbers.length === 1) {
      speak("Iniciando sorteio do Bingo!")
    } else if (!gameState.is_drawing && gameState.drawn_numbers.length > 0) {
      speak("Sorteio pausado.")
    }
  }, [gameState.is_drawing])

  // useEffect para anunciar vencedores
  useEffect(() => {
    if (gameState.winners && gameState.winners.length > 0) {
      // Buscar nomes dos vencedores pelos IDs
      const winnerNames = gameState.winners.map(winnerId => {
        const winner = gameState.players.find(player => player.id === winnerId)
        return winner ? winner.name : `Jogador ${winnerId}`
      })
      
      if (gameState.winners.length === 1) {
        speak(`BINGO! ${winnerNames[0]} ganhou o jogo! Parabéns!`, true)
      } else {
        speak(`BINGO! Temos múltiplos vencedores: ${winnerNames.join(', ')}! Parabéns a todos!`, true)
      }
    }
  }, [gameState.winners, gameState.players])

  // useEffect para anunciar novos jogadores
  useEffect(() => {
    // Pular o primeiro carregamento para evitar anunciar jogadores já existentes
    if (isInitialLoadRef.current) {
      prevPlayersRef.current = [...gameState.players]
      isInitialLoadRef.current = false
      return
    }
    
    if (gameState.players.length > prevPlayersRef.current.length) {
      // Encontrar novos jogadores
      const newPlayers = gameState.players.filter(player => 
        !prevPlayersRef.current.some(prevPlayer => prevPlayer.id === player.id)
      )
      
      // Anunciar cada novo jogador
      newPlayers.forEach(player => {
        speak(`${player.name} entrou no jogo!`)
      })
    } else if (gameState.players.length < prevPlayersRef.current.length && prevPlayersRef.current.length > 0) {
      // Encontrar jogadores que saíram
      const removedPlayers = prevPlayersRef.current.filter(prevPlayer => 
        !gameState.players.some(player => player.id === prevPlayer.id)
      )
      
      // Anunciar cada jogador que saiu
      removedPlayers.forEach(player => {
        speak(`${player.name} saiu do jogo.`)
      })
    }
    
    // Atualizar referência
    prevPlayersRef.current = [...gameState.players]
  }, [gameState.players])

  return (
    <div className="min-h-screen bg-gray-100 p-4">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-6">
          <h1 className="text-4xl font-bold text-gray-800 mb-4">Bingo do Rony</h1>
          
          {/* Indicador de conexão e usuário */}
          <div className="flex justify-center items-center gap-4 mb-4">
            <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm ${
              isConnected ? 'bg-green-100 text-green-800' : 
              isReconnecting ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'
            }`}>
              {isConnected ? <Wifi className="h-4 w-4" /> : <WifiOff className="h-4 w-4" />}
              {isConnected ? 'Conectado' : 
               isReconnecting ? `Reconectando... (${reconnectAttempts}/${maxReconnectAttempts})` : 'Desconectado'}
            </div>
            
            {userInfo.name && (
              <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm ${
                userInfo.is_admin ? 'bg-yellow-100 text-yellow-800' : 'bg-blue-100 text-blue-800'
              }`}>
                {userInfo.is_admin ? <Crown className="h-4 w-4" /> : <User className="h-4 w-4" />}
                {userInfo.name} {userInfo.is_admin ? '(Organizador)' : ''}
              </div>
            )}
            
            <Button
              size="sm"
              variant="outline"
              onClick={() => setShowChat(!showChat)}
              className="relative"
            >
              <MessageCircle className="h-4 w-4 mr-2" />
              Chat
              {gameState.chat_messages && gameState.chat_messages.length > 0 && (
                <Badge className="ml-2 bg-red-500 text-white text-xs">
                  {gameState.chat_messages.length}
                </Badge>
              )}
            </Button>
            
            <Button
              size="sm"
              variant="outline"
              onClick={openWhatsApp}
              className="bg-green-50 border-green-300 text-green-700 hover:bg-green-100"
            >
              <Phone className="h-4 w-4 mr-2" />
              Comprar Cartela
            </Button>
            
            {!userInfo.is_admin && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowAuthDialog(true)}
                className="bg-yellow-50 border-yellow-300 text-yellow-700 hover:bg-yellow-100"
              >
                <Crown className="h-4 w-4 mr-2" />
                Ser Organizador
              </Button>
            )}
          </div>
          
          {/* Número atual */}
          <div className="mb-6 mt-4">
            {gameState.current_number && (
              <div className="inline-block bg-red-500 text-white text-6xl font-bold px-8 py-4 rounded-lg shadow-lg">
                {getNumberColumn(gameState.current_number)}-{gameState.current_number}
              </div>
            )}
          </div>

          {/* Controles */}
          <div className="flex justify-center gap-4 mb-6 flex-wrap">
            <Button 
              onClick={toggleDrawing}
              className={`${gameState.is_drawing ? 'bg-red-500 hover:bg-red-600' : 'bg-green-500 hover:bg-green-600'}`}
              disabled={!isConnected || !userInfo.is_admin}
              title={!userInfo.is_admin ? "Apenas o organizador pode controlar o sorteio" : ""}
            >
              {gameState.is_drawing ? (
                <>
                  <Pause className="mr-2 h-4 w-4" />
                  Pausar Sorteio
                </>
              ) : (
                <>
                  <Play className="mr-2 h-4 w-4" />
                  Iniciar Sorteio
                </>
              )}
            </Button>
            
            <Button 
              onClick={newGame} 
              variant="outline" 
              disabled={!isConnected || !userInfo.is_admin}
              title={!userInfo.is_admin ? "Apenas o organizador pode iniciar novo jogo" : ""}
            >
              <RotateCcw className="mr-2 h-4 w-4" />
              Novo Jogo
            </Button>
            
            <Button 
              onClick={generateNewCards} 
              variant="outline" 
              disabled={!isConnected || !userInfo.is_admin}
              title={!userInfo.is_admin ? "Apenas o organizador pode gerar novas cartelas" : ""}
            >
              <Shuffle className="mr-2 h-4 w-4" />
              Gerar Novas Cartelas
            </Button>

            <Button 
              onClick={() => setShowPlayerDialog(true)} 
              variant="outline" 
              disabled={!isConnected || !userInfo.is_admin}
              title={!userInfo.is_admin ? "Apenas o organizador pode adicionar jogadores" : ""}
            >
              <UserPlus className="mr-2 h-4 w-4" />
              Novo Jogador
            </Button>

            <Button 
              onClick={() => setShowPrizeDialog(true)} 
              variant="outline" 
              disabled={!isConnected || !userInfo.is_admin}
              title={!userInfo.is_admin ? "Apenas o organizador pode configurar prêmio" : ""}
            >
              <Settings className="mr-2 h-4 w-4" />
              Configurar Prêmio
            </Button>

            <Button 
              onClick={() => setShowWhatsAppDialog(true)} 
              variant="outline" 
              disabled={!isConnected || !userInfo.is_admin}
              title={!userInfo.is_admin ? "Apenas o organizador pode configurar WhatsApp" : ""}
              className="bg-green-50 border-green-300 text-green-700 hover:bg-green-100"
            >
              <Phone className="mr-2 h-4 w-4" />
              Configurar WhatsApp
            </Button>
            
            <Button 
              onClick={toggleVoice}
              variant="outline"
              className={voiceEnabled ? "bg-purple-100 border-purple-300" : ""}
            >
              {voiceEnabled ? "🔇 Desativar Voz" : "🔊 Ativar Voz"}
            </Button>
            
            <Button 
              onClick={testVoice}
              variant="outline"
              disabled={!voiceEnabled}
            >
              🎵 Testar Voz
            </Button>
          </div>

          {/* Display do Prêmio */}
          <div className="mb-6">
            <Card className="max-w-md mx-auto bg-gradient-to-r from-yellow-50 to-orange-50 border-yellow-200">
              <CardContent className="p-4">
                <div className="flex items-center justify-center gap-3">
                  <Trophy className="h-6 w-6 text-yellow-600" />
                  <div className="text-center">
                    <div className="text-sm text-gray-600">Prêmio Atual</div>
                    <div className="text-2xl font-bold text-yellow-700">
                      R$ {calculateTotalPrize().toFixed(2)}
                    </div>
                    <div className="text-xs text-gray-500">
                      {gameState.players.length} jogador{gameState.players.length !== 1 ? 'es' : ''}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Status da Voz */}
          <div className="mb-6">
            <Card className="max-w-md mx-auto bg-gradient-to-r from-purple-50 to-indigo-50 border-purple-200">
              <CardContent className="p-4">
                <div className="flex items-center justify-center gap-3">
                  <div className="text-2xl">
                    {voiceEnabled ? "🔊" : "🔇"}
                  </div>
                  <div className="text-center">
                    <div className="text-sm text-gray-600">Sistema de Voz</div>
                    <div className={`text-lg font-bold ${voiceEnabled ? 'text-green-600' : 'text-red-600'}`}>
                      {voiceEnabled ? 'Ativado' : 'Desativado'}
                    </div>
                    {voiceEnabled && (
                      <div className="flex items-center gap-2 mt-2">
                        <span className="text-xs text-gray-500">Volume:</span>
                        <input
                          type="range"
                          min="0"
                          max="1"
                          step="0.1"
                          value={voiceVolume}
                          onChange={(e) => setVoiceVolume(parseFloat(e.target.value))}
                          className="w-20 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                        />
                        <span className="text-xs text-gray-500">{Math.round(voiceVolume * 100)}%</span>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Vencedores */}
          {gameState.winners.length > 0 && (
            <div className="mb-6">
              <div className="bg-yellow-100 border border-yellow-400 text-yellow-800 px-4 py-3 rounded-lg">
                <strong>🎉 Parabéns! </strong>
                {gameState.winners.length === 1 
                  ? `${gameState.players.find(p => p.id === gameState.winners[0])?.name} ganhou!`
                  : `${gameState.winners.map(id => gameState.players.find(p => p.id === id)?.name).join(', ')} ganharam!`
                }
              </div>
            </div>
          )}
        </div>

        {/* Cartelas dos jogadores */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-8">
          {gameState.players.map((player) => (
            <BingoCard
              key={player.id}
              player={player}
              onManualMark={handleManualMark}
              drawnNumbers={gameState.drawn_numbers}
              isConnected={isConnected}
              isAdmin={userInfo.is_admin}
              isDrawing={gameState.is_drawing}
              winners={gameState.winners}
            />
          ))}
        </div>

        {/* Números sorteados */}
        <Card>
          <CardHeader>
            <CardTitle>Números Sorteados ({gameState.drawn_numbers.length}/75)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-5 gap-4">
              {Object.entries(organizedNumbers).map(([column, numbers]) => (
                <div key={column}>
                  <h3 className="font-bold text-lg mb-2 text-center bg-blue-600 text-white py-1 rounded">
                    {column}
                  </h3>
                  <div className="flex flex-wrap gap-1 justify-center">
                    {numbers.map((number) => (
                      <Badge
                        key={number}
                        variant={number === gameState.current_number ? "default" : "secondary"}
                        className={number === gameState.current_number ? "bg-red-500" : ""}
                      >
                        {number}
                      </Badge>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Dialog para adicionar/editar jogador */}
        <PlayerDialog
          isOpen={showPlayerDialog}
          onClose={() => {
            setShowPlayerDialog(false)
            setEditingPlayer(null)
          }}
          onSave={(name) => {
            if (editingPlayer) {
              editPlayerName(editingPlayer.id, name)
            } else {
              addPlayer(name)
            }
          }}
          initialName={editingPlayer?.name || ''}
          title={editingPlayer ? 'Editar Nome do Jogador' : 'Adicionar Novo Jogador'}
        />

        {/* Dialog para configurar prêmio */}
        <PrizeConfigDialog
          isOpen={showPrizeDialog}
          onClose={() => setShowPrizeDialog(false)}
          basePrize={gameState.base_prize}
          prizeMultiplier={gameState.prize_multiplier}
          onSave={savePrizeConfig}
        />

        {/* Dialog para configurar WhatsApp */}
        <WhatsAppConfigDialog
          isOpen={showWhatsAppDialog}
          onClose={() => setShowWhatsAppDialog(false)}
          whatsappNumber={gameState.whatsapp_number}
          whatsappMessage={gameState.whatsapp_message}
          onSave={saveWhatsAppConfig}
        />

        {/* Chat */}
        {showChat && (
          <Card className="fixed bottom-4 right-4 w-80 h-96 z-50 shadow-lg">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">Chat</CardTitle>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setShowChat(false)}
                >
                  ×
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0 flex flex-col h-full">
              <ScrollArea className="flex-1 p-4">
                <div className="space-y-2">
                  {gameState.chat_messages && gameState.chat_messages.map((msg) => (
                    <div key={msg.id} className="text-sm">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`font-semibold ${msg.is_admin ? 'text-yellow-600' : 'text-blue-600'}`}>
                          {msg.is_admin && <Crown className="h-3 w-3 inline mr-1" />}
                          {msg.user_name}:
                        </span>
                      </div>
                      <div className="text-gray-700 ml-2">{msg.message}</div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
              <div className="p-4 border-t">
                <div className="flex gap-2">
                  <Input
                    placeholder="Digite sua mensagem..."
                    value={chatMessage}
                    onChange={(e) => setChatMessage(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && sendChatMessage()}
                    className="flex-1"
                  />
                  <Button
                    size="sm"
                    onClick={sendChatMessage}
                    disabled={!chatMessage.trim() || !isConnected}
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Dialog para autenticação como organizador */}
        <Dialog open={showAuthDialog} onOpenChange={setShowAuthDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Autenticar como Organizador</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="auth-name">Nome do Organizador</Label>
                <Input
                  id="auth-name"
                  type="text"
                  placeholder="Digite seu nome"
                  value={authName}
                  onChange={(e) => setAuthName(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="auth-password">Senha</Label>
                <Input
                  id="auth-password"
                  type="password"
                  placeholder="Digite a senha"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      authenticateAsAdmin()
                    }
                  }}
                />
              </div>
              {authError && (
                <div className="text-red-600 text-sm">{authError}</div>
              )}
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setShowAuthDialog(false)}>
                  Cancelar
                </Button>
                <Button onClick={authenticateAsAdmin} disabled={!authPassword.trim()}>
                  Autenticar
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Dialog para definir nome */}
        <Dialog open={showNameDialog} onOpenChange={setShowNameDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Bem-vindo ao Bingo!</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <p>Por favor, digite seu nome para participar do jogo:</p>
              <Input
                placeholder="Seu nome"
                onKeyPress={(e) => {
                  if (e.key === 'Enter' && e.target.value.trim()) {
                    setUserName(e.target.value.trim())
                  }
                }}
              />
              <div className="flex justify-end">
                <Button
                  onClick={(e) => {
                    const input = e.target.parentElement.previousElementSibling
                    if (input.value.trim()) {
                      setUserName(input.value.trim())
                    }
                  }}
                >
                  Confirmar
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}

export default App

