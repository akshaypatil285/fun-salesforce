public without sharing class TickTacToeController {
    
    @AuraEnabled(cacheable=false)
    public static String saveGameResult(String playerX, String playerO, String winner, String gameBoard, Integer movesCount) {
        try {
            // Validate inputs
            if (String.isBlank(playerX) || String.isBlank(playerO)) {
                throw new AuraHandledException('Player names cannot be empty');
            }
            
            // Create the game record
            Tic_Tac_Toe_Match__c match = new Tic_Tac_Toe_Match__c();
            match.Player_X__c = playerX;
            match.Player_O__c = playerO;
            match.Winner__c = winner;
            match.Game_Board__c = gameBoard;
            match.Moves_Count__c = movesCount;
            
            Database.SaveResult sr = Database.insert(match, false);
            if (sr.isSuccess()) {
                return sr.getId();
            } else {
                String errorMsg = 'Error saving game result: ';
                for (Database.Error err : sr.getErrors()) {
                    errorMsg += err.getMessage() + ' ';
                }
                throw new AuraHandledException(errorMsg);
            }
        } catch (Exception e) {
            System.debug('Error in saveGameResult: ' + e.getMessage());
            throw new AuraHandledException('Unable to save game result. Please try again.');
        }
    }
    
    @AuraEnabled(cacheable=true)
    public static Map<String, Object> getPlayerStats(String playerName) {
        try {
            Integer totalWins = 0;
            Integer totalLosses = 0;
            Integer totalDraws = 0;
            
            // Count wins
            totalWins = [SELECT COUNT() FROM Tic_Tac_Toe_Match__c 
                        WHERE (Player_X__c = :playerName AND Winner__c = 'X') 
                        OR (Player_O__c = :playerName AND Winner__c = 'O')];
            
            // Count losses
            totalLosses = [SELECT COUNT() FROM Tic_Tac_Toe_Match__c 
                          WHERE ((Player_X__c = :playerName AND Winner__c = 'O') 
                          OR (Player_O__c = :playerName AND Winner__c = 'X'))];
            
            // Count draws
            totalDraws = [SELECT COUNT() FROM Tic_Tac_Toe_Match__c 
                         WHERE (Player_X__c = :playerName OR Player_O__c = :playerName) 
                         AND Winner__c = 'Draw'];
            
            Map<String, Object> stats = new Map<String, Object>();
            stats.put('wins', totalWins);
            stats.put('losses', totalLosses);
            stats.put('draws', totalDraws);
            stats.put('total', totalWins + totalLosses + totalDraws);
            
            return stats;
        } catch (Exception e) {
            System.debug('Error in getPlayerStats: ' + e.getMessage());
            Map<String, Object> emptyStats = new Map<String, Object>();
            emptyStats.put('wins', 0);
            emptyStats.put('losses', 0);
            emptyStats.put('draws', 0);
            emptyStats.put('total', 0);
            return emptyStats;
        }
    }
    
    @AuraEnabled(cacheable=true)
    public static List<Map<String, Object>> getRecentMatches(Integer limitCount) {
        try {
            List<Tic_Tac_Toe_Match__c> matches = [
                SELECT Id, Name, Player_X__c, Player_O__c, Winner__c, CreatedDate, Moves_Count__c
                FROM Tic_Tac_Toe_Match__c
                ORDER BY CreatedDate DESC
                LIMIT :limitCount
            ];
            
            List<Map<String, Object>> result = new List<Map<String, Object>>();
            for (Tic_Tac_Toe_Match__c match : matches) {
                Map<String, Object> matchData = new Map<String, Object>();
                matchData.put('id', match.Id);
                matchData.put('name', match.Name);
                matchData.put('playerX', match.Player_X__c);
                matchData.put('playerO', match.Player_O__c);
                matchData.put('winner', match.Winner__c);
                matchData.put('createdDate', match.CreatedDate);
                matchData.put('movesCount', match.Moves_Count__c);
                result.add(matchData);
            }
            
            return result;
        } catch (Exception e) {
            System.debug('Error in getRecentMatches: ' + e.getMessage());
            return new List<Map<String, Object>>();
        }
    }
}
