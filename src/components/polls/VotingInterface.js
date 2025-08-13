import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FiCheck, 
  FiMove, 
  FiStar, 
  FiUsers, 
  FiArrowUp,
  FiArrowDown,
  FiUser
} from 'react-icons/fi';
import { VOTE_TYPES } from '../../utils/constants';
import { formatNumber } from '../../utils/helpers';

const VotingInterface = ({ 
  poll, 
  onVote, 
  isVoting, 
  hasVoted, 
  userVotes = [],
  showResults = false 
}) => {
  const [selectedChoices, setSelectedChoices] = useState(userVotes);
  const [rankedChoices, setRankedChoices] = useState([]);
  const [weightedVotes, setWeightedVotes] = useState({});
  const [delegatedTo, setDelegatedTo] = useState(null);

  const voteType = poll.voteType || VOTE_TYPES.SINGLE;
  const totalVotes = poll.choices?.reduce((sum, choice) => sum + (choice.votes || 0), 0) || 0;

  useEffect(() => {
    if (hasVoted) {
      setSelectedChoices(userVotes);
      
      // Initialize ranked choices if it's a ranked vote
      if (voteType === VOTE_TYPES.RANKED && userVotes.length > 0) {
        setRankedChoices(userVotes);
      }
      
      // Initialize weighted votes if it's a weighted vote
      if (voteType === VOTE_TYPES.WEIGHTED && poll.userWeights) {
        setWeightedVotes(poll.userWeights);
      }
    }
  }, [hasVoted, userVotes, voteType, poll.userWeights]);

  const handleSingleChoice = (choiceIndex) => {
    if (hasVoted || isVoting) return;
    
    setSelectedChoices([choiceIndex]);
    onVote(choiceIndex, voteType);
  };

  const handleMultipleChoice = (choiceIndex) => {
    if (hasVoted || isVoting) return;
    
    const newSelection = selectedChoices.includes(choiceIndex)
      ? selectedChoices.filter(i => i !== choiceIndex)
      : [...selectedChoices, choiceIndex];
    
    setSelectedChoices(newSelection);
  };

  const handleRankedChoice = (choiceIndex) => {
    if (hasVoted || isVoting) return;
    
    const newRanked = rankedChoices.includes(choiceIndex)
      ? rankedChoices.filter(i => i !== choiceIndex)
      : [...rankedChoices, choiceIndex];
    
    setRankedChoices(newRanked);
  };

  const moveRankedChoice = (fromIndex, toIndex) => {
    if (hasVoted || isVoting) return;
    
    const newRanked = [...rankedChoices];
    const [movedItem] = newRanked.splice(fromIndex, 1);
    newRanked.splice(toIndex, 0, movedItem);
    setRankedChoices(newRanked);
  };

  const handleWeightedVote = (choiceIndex, weight) => {
    if (hasVoted || isVoting) return;
    
    setWeightedVotes(prev => ({
      ...prev,
      [choiceIndex]: weight
    }));
  };

  const submitVote = () => {
    if (isVoting) return;
    
    let voteData;
    
    switch (voteType) {
      case VOTE_TYPES.MULTIPLE:
        voteData = selectedChoices;
        break;
      case VOTE_TYPES.RANKED:
        voteData = rankedChoices;
        break;
      case VOTE_TYPES.WEIGHTED:
        voteData = weightedVotes;
        break;
      case VOTE_TYPES.DELEGATED:
        voteData = { delegatedTo };
        break;
      default:
        voteData = selectedChoices;
    }
    
    onVote(voteData, voteType);
  };

  const getVotePercentage = (votes) => {
    return totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0;
  };

  const isChoiceSelected = (index) => {
    switch (voteType) {
      case VOTE_TYPES.RANKED:
        return rankedChoices.includes(index);
      case VOTE_TYPES.WEIGHTED:
        return weightedVotes[index] > 0;
      default:
        return selectedChoices.includes(index);
    }
  };

  const getRankPosition = (choiceIndex) => {
    return rankedChoices.indexOf(choiceIndex) + 1;
  };

  const renderChoice = (choice, index) => {
    const isSelected = isChoiceSelected(index);
    const percentage = getVotePercentage(choice.votes || 0);
    
    return (
      <motion.div
        key={index}
        layout
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        whileHover={!hasVoted && !isVoting ? { scale: 1.01 } : {}}
        whileTap={!hasVoted && !isVoting ? { scale: 0.99 } : {}}
        className={`relative overflow-hidden rounded-xl border-2 transition-all cursor-pointer ${
          hasVoted || isVoting ? 'cursor-default' : 'cursor-pointer'
        } ${
          isSelected
            ? 'border-indigo-500 bg-indigo-50'
            : 'border-slate-200 hover:border-indigo-300 hover:bg-slate-50'
        }`}
        onClick={() => {
          switch (voteType) {
            case VOTE_TYPES.SINGLE:
              handleSingleChoice(index);
              break;
            case VOTE_TYPES.MULTIPLE:
              handleMultipleChoice(index);
              break;
            case VOTE_TYPES.RANKED:
              handleRankedChoice(index);
              break;
            default:
              handleSingleChoice(index);
          }
        }}
      >
        {/* Vote Progress Bar */}
        {showResults && (
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${percentage}%` }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className={`absolute inset-y-0 left-0 ${
              isSelected
                ? 'bg-gradient-to-r from-indigo-200 to-indigo-300'
                : 'bg-slate-100'
            }`}
          />
        )}
        
        <div className="relative p-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            {/* Choice Indicator */}
            {voteType === VOTE_TYPES.RANKED ? (
              <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center font-bold ${
                isSelected
                  ? 'border-indigo-500 bg-indigo-500 text-white'
                  : 'border-slate-300 text-slate-400'
              }`}>
                {isSelected ? getRankPosition(index) : ''}
              </div>
            ) : (
              <div className={`w-4 h-4 border-2 flex items-center justify-center ${
                poll.allowMultiple || voteType === VOTE_TYPES.MULTIPLE ? 'rounded' : 'rounded-full'
              } ${
                isSelected
                  ? 'border-indigo-500 bg-indigo-500'
                  : 'border-slate-300'
              }`}>
                {isSelected && (
                  <FiCheck className="w-3 h-3 text-white" />
                )}
              </div>
            )}
            
            <div className="flex-1">
              <span className="font-medium text-slate-900">{choice.text}</span>
              {choice.description && (
                <p className="text-sm text-slate-600 mt-1">{choice.description}</p>
              )}
            </div>
            
            {choice.image && (
              <img 
                src={choice.image} 
                alt={choice.text}
                className="w-12 h-12 rounded-lg object-cover"
                loading="lazy"
              />
            )}
          </div>
          
          {/* Results Display */}
          {showResults && (
            <div className="flex items-center space-x-3">
              <div className="text-right">
                <div className="font-bold text-slate-900">{percentage}%</div>
                <div className="text-sm text-slate-600">
                  {formatNumber(choice.votes || 0)} votes
                </div>
              </div>
              
              {/* Trending indicator */}
              {choice.trending && (
                <div className="text-green-600">
                  <FiArrowUp className="w-4 h-4" />
                </div>
              )}
            </div>
          )}
          
          {/* Weighted Vote Input */}
          {voteType === VOTE_TYPES.WEIGHTED && !hasVoted && (
            <div className="ml-4">
              <input
                type="range"
                min="0"
                max="10"
                value={weightedVotes[index] || 0}
                onChange={(e) => handleWeightedVote(index, parseInt(e.target.value))}
                className="w-20"
                onClick={(e) => e.stopPropagation()}
              />
              <div className="text-center text-sm font-medium">
                {weightedVotes[index] || 0}
              </div>
            </div>
          )}
        </div>
        
        {/* Rank Controls for Ranked Voting */}
        {voteType === VOTE_TYPES.RANKED && isSelected && !hasVoted && (
          <div className="absolute right-2 top-1/2 transform -translate-y-1/2 flex flex-col space-y-1">
            <button
              onClick={(e) => {
                e.stopPropagation();
                const currentIndex = rankedChoices.indexOf(index);
                if (currentIndex > 0) {
                  moveRankedChoice(currentIndex, currentIndex - 1);
                }
              }}
              className="p-1 text-slate-400 hover:text-indigo-600 transition-colors"
            >
              <FiArrowUp className="w-3 h-3" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                const currentIndex = rankedChoices.indexOf(index);
                if (currentIndex < rankedChoices.length - 1) {
                  moveRankedChoice(currentIndex, currentIndex + 1);
                }
              }}
              className="p-1 text-slate-400 hover:text-indigo-600 transition-colors"
            >
              <FiArrowDown className="w-3 h-3" />
            </button>
          </div>
        )}
      </motion.div>
    );
  };

  return (
    <div className="space-y-3">
      {/* Choices */}
      <div className="space-y-2">
        <AnimatePresence>
          {poll.choices?.map((choice, index) => renderChoice(choice, index))}
        </AnimatePresence>
      </div>

      {/* Delegation Interface */}
      {voteType === VOTE_TYPES.DELEGATED && !hasVoted && (
        <div className="mt-6 p-4 bg-slate-50 rounded-xl">
          <h4 className="font-medium text-slate-900 mb-3">Delegate your vote</h4>
          <div className="flex items-center space-x-3">
            <FiUser className="w-5 h-5 text-slate-600" />
            <input
              type="text"
              placeholder="Enter username to delegate to..."
              value={delegatedTo || ''}
              onChange={(e) => setDelegatedTo(e.target.value)}
              className="flex-1 px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
          </div>
        </div>
      )}

      {/* Submit Button for Multi-step Voting */}
      {(voteType === VOTE_TYPES.MULTIPLE || 
        voteType === VOTE_TYPES.RANKED || 
        voteType === VOTE_TYPES.WEIGHTED ||
        voteType === VOTE_TYPES.DELEGATED) && !hasVoted && (
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={submitVote}
          disabled={
            isVoting || 
            (voteType === VOTE_TYPES.MULTIPLE && selectedChoices.length === 0) ||
            (voteType === VOTE_TYPES.RANKED && rankedChoices.length === 0) ||
            (voteType === VOTE_TYPES.WEIGHTED && Object.keys(weightedVotes).length === 0) ||
            (voteType === VOTE_TYPES.DELEGATED && !delegatedTo)
          }
          className="w-full py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl font-medium hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isVoting ? 'Submitting Vote...' : 'Submit Vote'}
        </motion.button>
      )}

      {/* Voting Instructions */}
      {!hasVoted && (
        <div className="text-sm text-slate-500 text-center">
          {voteType === VOTE_TYPES.SINGLE && 'Click on one option to vote'}
          {voteType === VOTE_TYPES.MULTIPLE && 'Select multiple options, then click Submit Vote'}
          {voteType === VOTE_TYPES.RANKED && 'Click options to rank them, use arrows to reorder'}
          {voteType === VOTE_TYPES.WEIGHTED && 'Use sliders to assign weights, then submit'}
          {voteType === VOTE_TYPES.DELEGATED && 'Enter a username to delegate your vote to'}
        </div>
      )}

      {/* Vote Change Option */}
      {hasVoted && poll.allowVoteChange && (
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => {
            // Reset voting state to allow change
            setSelectedChoices([]);
            setRankedChoices([]);
            setWeightedVotes({});
            setDelegatedTo(null);
          }}
          className="w-full py-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
        >
          Change Your Vote
        </motion.button>
      )}
    </div>
  );
};

export default VotingInterface;